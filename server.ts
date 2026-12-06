import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  classifyRiskScore,
  evaluateDeterministicRules,
  inspectUrlLexically,
} from './src/utils/scamRules.ts';
import { parseRawEmailContent } from './src/utils/emailParser.ts';
import { inspectDomainDns, inspectTlsCertificate } from './server/dnsInspector.ts';
import { getProviderHealth, queryExternalThreatIntel } from './server/threatIntel.ts';
import {
  analyzeSubmissionWithGemini,
  chatWithCopilot,
  GeminiConfigError,
} from './server/geminiService.ts';
import type {
  ExternalIntelligenceResult,
  RedFlag,
  ScanCategory,
  ScanReport,
  WebsiteTechnicalInfo,
} from './src/types/trustlens.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', true);
app.use(express.json({ limit: '10mb' }));

// Simple sliding-window rate limiter for /api/* routes
const rateBucket = new Map<string, number[]>();
function apiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 80;
  const hits = (rateBucket.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  hits.push(now);
  rateBucket.set(ip, hits);
  if (hits.length > maxRequests) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute before scanning again.',
    });
    return;
  }
  next();
}
app.use('/api', apiRateLimiter);

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'message/rfc822',
  'text/plain',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      ALLOWED_MIME_TYPES.has(file.mimetype) ||
      ['.png', '.jpg', '.jpeg', '.webp', '.pdf', '.eml', '.txt'].includes(ext)
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Unsupported file type. Allowed: PNG, JPG, WEBP, PDF, EML, TXT.'
        )
      );
    }
  },
});

const scanCategoryEnum = z.enum([
  'url',
  'sms',
  'whatsapp',
  'email',
  'social_message',
  'instagram_ad',
  'facebook_ad',
  'shopping_offer',
  'job_offer',
  'investment',
  'loan_offer',
  'screenshot',
  'image',
  'qr_code',
  'pdf',
  'phone_number',
  'upi_payment',
  'email_headers',
]);

function mergeUniqueStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b].filter(Boolean)));
}

function mergeRedFlags(localFlags: RedFlag[], aiFlags: RedFlag[]): RedFlag[] {
  const combined = [...localFlags];
  const existingTitles = new Set(localFlags.map((f) => f.title.toLowerCase()));
  for (const af of aiFlags) {
    if (!existingTitles.has(af.title.toLowerCase())) {
      combined.push(af);
    }
  }
  return combined;
}

function handleApiError(err: unknown, res: Response) {
  if (err instanceof GeminiConfigError) {
    res.status(503).json({
      error: err.message,
      code: err.code,
    });
    return;
  }
  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: 'Invalid request payload.',
      details: err.issues.map((i) => i.message),
    });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Internal server error';
  const status =
    msg.includes('Unsupported file type') || msg.includes('File too large')
      ? 400
      : 500;
  res.status(status).json({ error: msg });
}

app.get('/api/health', (_req, res) => {
  res.json(getProviderHealth());
});

app.post('/api/analyze', upload.single('file'), async (req, res) => {
  try {
    const rawCategory = req.body?.category ?? 'whatsapp';
    const category = scanCategoryEnum.parse(rawCategory) as ScanCategory;
    const textContent = String(req.body?.content ?? '').slice(0, 50_000);
    const allowExternalIntel =
      req.body?.allowExternalIntel === true ||
      req.body?.allowExternalIntel === 'true';

    let effectiveText = textContent;
    let filePayload:
      | { mimeType: string; base64Data: string; filename?: string }
      | undefined;

    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (
        req.file.mimetype === 'message/rfc822' ||
        req.file.mimetype === 'text/plain' ||
        ext === '.eml' ||
        ext === '.txt'
      ) {
        const decoded = req.file.buffer.toString('utf8').slice(0, 50_000);
        effectiveText = effectiveText
          ? `${effectiveText}\n\n${decoded}`
          : decoded;
      } else {
        filePayload = {
          mimeType: req.file.mimetype || 'image/png',
          base64Data: req.file.buffer.toString('base64'),
          filename: req.file.originalname,
        };
      }
    }

    if (!effectiveText.trim() && !filePayload) {
      res.status(400).json({
        error: 'Please enter content or attach a supported file to analyze.',
      });
      return;
    }

    const deterministic = evaluateDeterministicRules(effectiveText, category);
    const emailInfo =
      category === 'email' ||
      category === 'email_headers' ||
      /^(from|received|authentication-results):/im.test(effectiveText)
        ? parseRawEmailContent(effectiveText)
        : undefined;

    // Perform DNS/TLS checks for extracted websites (max 2)
    const enrichedWebsites: WebsiteTechnicalInfo[] = [];
    for (const site of deterministic.websiteInfo.slice(0, 2)) {
      const dnsInfo = await inspectDomainDns(site.hostname, site.rootDomain);
      const tlsInfo =
        site.protocol === 'https'
          ? await inspectTlsCertificate(site.hostname, dnsInfo.aRecords[0])
          : { checked: false, valid: false, error: 'Non-HTTPS URL' };
      enrichedWebsites.push({
        ...site,
        dns: dnsInfo,
        tls: tlsInfo,
      });
    }

    if (emailInfo?.fromDomain) {
      const domainDns = await inspectDomainDns(
        emailInfo.fromDomain,
        emailInfo.fromDomain
      );
      emailInfo.dnsCheckPerformed = domainDns.checked;
    }

    const urlsToCheck =
      category === 'url' && effectiveText.trim() && deterministic.indicators.urls.length === 0
        ? [effectiveText.trim()]
        : deterministic.indicators.urls;

    const externalIntel = await queryExternalThreatIntel(
      urlsToCheck,
      allowExternalIntel
    );

    const deterministicSummary = JSON.stringify(
      {
        localRuleScore: deterministic.score,
        localRedFlags: deterministic.redFlags,
        indicators: deterministic.indicators,
        websiteTechnical: enrichedWebsites,
        emailForensics: emailInfo,
        upiInfo: deterministic.upiInfo,
        externalIntel,
      },
      null,
      2
    );

    const { result: aiResult, modelUsed } = await analyzeSubmissionWithGemini({
      category,
      textContent: effectiveText,
      deterministicContext: deterministicSummary,
      file: filePayload,
    });

    // Combine deterministic, external intel, and Gemini score conservatively
    let finalScore = aiResult.risk_score;
    const intelMatched = externalIntel.some((e) => e.status === 'matched');
    if (intelMatched) {
      finalScore = Math.max(finalScore, 88);
    } else if (deterministic.score > finalScore) {
      finalScore = Math.round(deterministic.score * 0.4 + finalScore * 0.6);
    }
    finalScore = Math.max(0, Math.min(100, finalScore));

    const insufficient =
      aiResult.verdict === 'insufficient_evidence' &&
      deterministic.redFlags.length === 0 &&
      !intelMatched;
    const classified = classifyRiskScore(finalScore, insufficient);

    const hasLiveIntel = externalIntel.some(
      (e) => e.available && (e.status === 'matched' || e.status === 'clean')
    );

    const report: ScanReport = {
      id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      submissionType: category,
      submissionLabel:
        filePayload?.filename ||
        effectiveText.trim().slice(0, 72) ||
        'Submitted artifact',
      verdict: classified.verdict,
      risk_score: finalScore,
      risk_level: classified.risk_level,
      confidence: aiResult.confidence,
      analysis_type: hasLiveIntel ? 'combined' : 'ai_analysis',
      summary: aiResult.summary,
      scam_category: aiResult.scam_category,
      attacker_objective: aiResult.attacker_objective,
      red_flags: mergeRedFlags(deterministic.redFlags, aiResult.red_flags),
      social_engineering:
        aiResult.social_engineering.length > 0
          ? aiResult.social_engineering
          : deterministic.socialEngineering,
      indicators: {
        urls: mergeUniqueStrings(
          deterministic.indicators.urls,
          aiResult.indicators.urls
        ),
        domains: mergeUniqueStrings(
          deterministic.indicators.domains,
          aiResult.indicators.domains
        ),
        emails: mergeUniqueStrings(
          deterministic.indicators.emails,
          aiResult.indicators.emails
        ),
        phone_numbers: mergeUniqueStrings(
          deterministic.indicators.phone_numbers,
          aiResult.indicators.phone_numbers
        ),
        upi_ids: mergeUniqueStrings(
          deterministic.indicators.upi_ids,
          aiResult.indicators.upi_ids
        ),
        keywords: mergeUniqueStrings(
          deterministic.indicators.keywords,
          aiResult.indicators.keywords
        ),
      },
      external_intelligence: externalIntel,
      recommended_actions: aiResult.recommended_actions,
      things_to_avoid: aiResult.things_to_avoid,
      verification_steps: aiResult.verification_steps,
      limitations: [
        ...aiResult.limitations,
        'Risk score (0–100) is an estimated risk index based on extracted patterns and AI analysis, not a statistical guarantee of fraud or safety.',
      ],
      website_info: enrichedWebsites.length > 0 ? enrichedWebsites : undefined,
      email_info: emailInfo,
      upi_info: deterministic.upiInfo,
      modelUsed,
    };

    res.json(report);
  } catch (err) {
    handleApiError(err, res);
  }
});

app.post('/api/website/inspect', async (req, res) => {
  try {
    const schema = z.object({
      url: z.string().min(3).max(2048),
      allowExternalIntel: z.boolean().optional().default(false),
    });
    const { url, allowExternalIntel } = schema.parse(req.body);
    const lexical = inspectUrlLexically(url);
    if (!lexical) {
      res.status(400).json({ error: 'Please enter a valid website URL.' });
      return;
    }

    const dnsInfo = await inspectDomainDns(lexical.hostname, lexical.rootDomain);
    const tlsInfo =
      lexical.protocol === 'https'
        ? await inspectTlsCertificate(lexical.hostname, dnsInfo.aRecords[0])
        : {
            checked: false,
            valid: false,
            error: 'Site uses unencrypted HTTP rather than HTTPS.',
          };

    const websiteFull: WebsiteTechnicalInfo = {
      ...lexical,
      dns: dnsInfo,
      tls: tlsInfo,
    };

    const deterministic = evaluateDeterministicRules(lexical.normalizedUrl, 'url');
    const externalIntel = await queryExternalThreatIntel(
      [lexical.normalizedUrl],
      allowExternalIntel
    );

    const { result: aiResult, modelUsed } = await analyzeSubmissionWithGemini({
      category: 'url',
      textContent: lexical.normalizedUrl,
      deterministicContext: JSON.stringify(
        {
          websiteTechnical: websiteFull,
          localRedFlags: deterministic.redFlags,
          externalIntel,
        },
        null,
        2
      ),
    });

    const intelMatched = externalIntel.some((e) => e.status === 'matched');
    let finalScore = Math.max(
      aiResult.risk_score,
      Math.round(deterministic.score * 0.4 + aiResult.risk_score * 0.6)
    );
    if (intelMatched) finalScore = Math.max(finalScore, 90);
    finalScore = Math.max(0, Math.min(100, finalScore));

    const classified = classifyRiskScore(finalScore, false);
    const hasLiveIntel = externalIntel.some(
      (e) => e.available && (e.status === 'matched' || e.status === 'clean')
    );

    const report: ScanReport = {
      id: `tl_web_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      submissionType: 'url',
      submissionLabel: lexical.hostname,
      verdict: classified.verdict,
      risk_score: finalScore,
      risk_level: classified.risk_level,
      confidence: aiResult.confidence,
      analysis_type: hasLiveIntel ? 'combined' : 'ai_analysis',
      summary: aiResult.summary,
      scam_category: aiResult.scam_category,
      attacker_objective: aiResult.attacker_objective,
      red_flags: mergeRedFlags(deterministic.redFlags, aiResult.red_flags),
      social_engineering: aiResult.social_engineering,
      indicators: {
        urls: mergeUniqueStrings([lexical.normalizedUrl], aiResult.indicators.urls),
        domains: mergeUniqueStrings([lexical.hostname], aiResult.indicators.domains),
        emails: aiResult.indicators.emails,
        phone_numbers: aiResult.indicators.phone_numbers,
        upi_ids: aiResult.indicators.upi_ids,
        keywords: aiResult.indicators.keywords,
      },
      external_intelligence: externalIntel,
      recommended_actions: aiResult.recommended_actions,
      things_to_avoid: aiResult.things_to_avoid,
      verification_steps: aiResult.verification_steps,
      limitations: [
        ...aiResult.limitations,
        'No arbitrary HTML content was fetched from the target site directly from this server to preserve isolation.',
      ],
      website_info: [websiteFull],
      modelUsed,
    };

    res.json(report);
  } catch (err) {
    handleApiError(err, res);
  }
});

app.post('/api/email/analyze', upload.single('file'), async (req, res) => {
  try {
    let rawContent = String(req.body?.content ?? '').slice(0, 60_000);
    if (req.file) {
      rawContent = req.file.buffer.toString('utf8').slice(0, 60_000);
    }
    if (!rawContent.trim()) {
      res.status(400).json({ error: 'Please paste email content/headers or upload an .eml file.' });
      return;
    }

    const emailInfo = parseRawEmailContent(rawContent);
    const deterministic = evaluateDeterministicRules(rawContent, 'email');
    if (emailInfo.fromDomain) {
      const dnsCheck = await inspectDomainDns(emailInfo.fromDomain, emailInfo.fromDomain);
      emailInfo.dnsCheckPerformed = dnsCheck.checked;
    }

    const allowExternalIntel =
      req.body?.allowExternalIntel === true ||
      req.body?.allowExternalIntel === 'true';
    const externalIntel = await queryExternalThreatIntel(
      deterministic.indicators.urls,
      allowExternalIntel
    );

    const { result: aiResult, modelUsed } = await analyzeSubmissionWithGemini({
      category: 'email',
      textContent: rawContent,
      deterministicContext: JSON.stringify(
        {
          emailForensics: emailInfo,
          localRedFlags: deterministic.redFlags,
          indicators: deterministic.indicators,
          externalIntel,
        },
        null,
        2
      ),
    });

    let authBonus = 0;
    const localEmailFlags: RedFlag[] = [...deterministic.redFlags];
    if (emailInfo.spf === 'fail') {
      authBonus += 25;
      localEmailFlags.push({
        title: 'SPF Header Authentication Failed',
        evidence: 'Authentication-Results reports spf=fail',
        explanation: 'The sending server IP is not authorized by the claimed sender domain SPF record.',
        severity: 'high',
        source: 'local_rule',
      });
    }
    if (emailInfo.dmarc === 'fail') {
      authBonus += 25;
      localEmailFlags.push({
        title: 'DMARC Policy Check Failed',
        evidence: 'Authentication-Results reports dmarc=fail',
        explanation: 'The message failed domain alignment under DMARC.',
        severity: 'high',
        source: 'local_rule',
      });
    }
    if (emailInfo.domainMismatch) {
      authBonus += 22;
      localEmailFlags.push({
        title: 'Sender / Reply-To / Display Name Mismatch',
        evidence: emailInfo.mismatchDetails.join(' '),
        explanation: 'Mismatched sender and reply domains or spoofed brand display names strongly indicate phishing.',
        severity: 'high',
        source: 'local_rule',
      });
    }

    const finalScore = Math.max(
      0,
      Math.min(100, Math.max(aiResult.risk_score, Math.min(100, deterministic.score + authBonus)))
    );
    const classified = classifyRiskScore(finalScore, false);

    const report: ScanReport = {
      id: `tl_eml_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      submissionType: 'email',
      submissionLabel: emailInfo.subject || emailInfo.from || 'Email Investigation',
      verdict: classified.verdict,
      risk_score: finalScore,
      risk_level: classified.risk_level,
      confidence: aiResult.confidence,
      analysis_type: 'ai_analysis',
      summary: aiResult.summary,
      scam_category: aiResult.scam_category,
      attacker_objective: aiResult.attacker_objective,
      red_flags: mergeRedFlags(localEmailFlags, aiResult.red_flags),
      social_engineering: aiResult.social_engineering,
      indicators: {
        urls: mergeUniqueStrings(deterministic.indicators.urls, aiResult.indicators.urls),
        domains: mergeUniqueStrings(deterministic.indicators.domains, aiResult.indicators.domains),
        emails: mergeUniqueStrings(deterministic.indicators.emails, aiResult.indicators.emails),
        phone_numbers: mergeUniqueStrings(deterministic.indicators.phone_numbers, aiResult.indicators.phone_numbers),
        upi_ids: mergeUniqueStrings(deterministic.indicators.upi_ids, aiResult.indicators.upi_ids),
        keywords: mergeUniqueStrings(deterministic.indicators.keywords, aiResult.indicators.keywords),
      },
      external_intelligence: externalIntel,
      recommended_actions: aiResult.recommended_actions,
      things_to_avoid: aiResult.things_to_avoid,
      verification_steps: aiResult.verification_steps,
      limitations: [
        ...aiResult.limitations,
        'SPF/DKIM/DMARC status cards reflect headers present in the submitted email unless a live DNS TXT check was performed on the sender domain.',
      ],
      email_info: emailInfo,
      modelUsed,
    };

    res.json(report);
  } catch (err) {
    handleApiError(err, res);
  }
});

app.post('/api/identity/check', async (req, res) => {
  try {
    const schema = z.object({
      identityType: z.enum(['phone', 'upi', 'email', 'social']),
      identifier: z.string().min(3).max(500),
      contextNotes: z.string().max(10_000).optional().default(''),
    });
    const { identityType, identifier, contextNotes } = schema.parse(req.body);
    const combinedText = `${identifier}\n${contextNotes}`.trim();
    const category: ScanCategory =
      identityType === 'phone'
        ? 'phone_number'
        : identityType === 'upi'
          ? 'upi_payment'
          : identityType === 'email'
            ? 'email'
            : 'social_message';

    const deterministic = evaluateDeterministicRules(combinedText, category);
    const { result: aiResult, modelUsed } = await analyzeSubmissionWithGemini({
      category,
      textContent: combinedText,
      deterministicContext: JSON.stringify(
        {
          identityType,
          identifier,
          note: 'No private telecom subscriber database or bank KYC owner lookup was performed.',
          localRuleScore: deterministic.score,
          localRedFlags: deterministic.redFlags,
          indicators: deterministic.indicators,
        },
        null,
        2
      ),
    });

    const insufficient =
      !contextNotes.trim() &&
      deterministic.redFlags.length === 0 &&
      aiResult.risk_score < 30;
    const classified = classifyRiskScore(aiResult.risk_score, insufficient);

    const report: ScanReport = {
      id: `tl_id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      submissionType: category,
      submissionLabel: `${identityType.toUpperCase()}: ${identifier.slice(0, 48)}`,
      verdict: classified.verdict,
      risk_score: aiResult.risk_score,
      risk_level: classified.risk_level,
      confidence: insufficient ? 'low' : aiResult.confidence,
      analysis_type: 'ai_analysis',
      summary: aiResult.summary,
      scam_category: aiResult.scam_category,
      attacker_objective: aiResult.attacker_objective,
      red_flags: mergeRedFlags(deterministic.redFlags, aiResult.red_flags),
      social_engineering: aiResult.social_engineering,
      indicators: deterministic.indicators,
      external_intelligence: [
        {
          provider: 'Telecom / Caller Registry',
          status: 'unconfigured',
          available: false,
          detail:
            'No live telecom subscriber or caller-ID ownership database is connected. Assessment reflects contextual & format indicators only.',
        },
      ],
      recommended_actions: aiResult.recommended_actions,
      things_to_avoid: aiResult.things_to_avoid,
      verification_steps: aiResult.verification_steps,
      limitations: [
        ...aiResult.limitations,
        'An unfamiliar phone number, email, or UPI ID without contextual scam indicators cannot be labeled fraudulent solely from its format.',
      ],
      modelUsed,
    };

    res.json(report);
  } catch (err) {
    handleApiError(err, res);
  }
});

app.post('/api/copilot', upload.single('file'), async (req, res) => {
  try {
    const rawMessages = req.body?.messages;
    const parsedMessages =
      typeof rawMessages === 'string' ? JSON.parse(rawMessages) : rawMessages;
    const schema = z.object({
      messages: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string().min(1).max(12_000),
          })
        )
        .min(1),
      language: z.enum(['en', 'ta', 'hi']).optional().default('en'),
    });
    const { messages, language } = schema.parse({
      messages: parsedMessages,
      language: req.body?.language ?? 'en',
    });

    const image = req.file
      ? {
          mimeType: req.file.mimetype || 'image/png',
          base64Data: req.file.buffer.toString('base64'),
        }
      : undefined;

    const result = await chatWithCopilot({ messages, language, image });
    res.json(result);
  } catch (err) {
    handleApiError(err, res);
  }
});

app.post('/api/intel/lookup', async (req, res) => {
  try {
    const schema = z.object({
      indicator: z.string().min(3).max(2048),
      allowExternalIntel: z.boolean().default(true),
    });
    const { indicator, allowExternalIntel } = schema.parse(req.body);
    const lexical = inspectUrlLexically(indicator);
    const results: ExternalIntelligenceResult[] = await queryExternalThreatIntel(
      [lexical?.normalizedUrl || indicator],
      allowExternalIntel
    );
    const dnsInfo = lexical
      ? await inspectDomainDns(lexical.hostname, lexical.rootDomain)
      : undefined;
    res.json({
      indicator: lexical?.normalizedUrl || indicator,
      lexical,
      dns: dnsInfo,
      providers: results,
    });
  } catch (err) {
    handleApiError(err, res);
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRUSTLENS AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
