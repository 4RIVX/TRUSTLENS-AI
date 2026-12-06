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
import {
  inspectDomainDns as defaultInspectDomainDns,
  inspectTlsCertificate as defaultInspectTlsCertificate,
} from './server/dnsInspector.ts';
import {
  getProviderHealth as defaultGetProviderHealth,
  queryExternalThreatIntel as defaultQueryExternalThreatIntel,
} from './server/threatIntel.ts';
import {
  analyzeSubmissionWithGemini as defaultAnalyzeSubmissionWithGemini,
  chatWithCopilot as defaultChatWithCopilot,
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

const EXT_TO_MIMES: Record<string, Set<string>> = {
  '.png': new Set(['image/png']),
  '.jpg': new Set(['image/jpeg', 'image/jpg']),
  '.jpeg': new Set(['image/jpeg', 'image/jpg']),
  '.webp': new Set(['image/webp']),
  '.pdf': new Set(['application/pdf']),
  '.eml': new Set(['message/rfc822', 'text/plain', 'application/octet-stream']),
  '.txt': new Set(['text/plain']),
};

export function isAllowedUploadDescriptor(filename: string, mimeType: string): boolean {
  const ext = path.extname(filename || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase().trim();
  if (!ext || !EXT_TO_MIMES[ext]) {
    return false;
  }
  return EXT_TO_MIMES[ext].has(mime);
}

export function validateUploadedFileBuffer(
  buffer: Buffer,
  filename: string,
  mimeType: string
): { valid: boolean; reason?: string } {
  if (!buffer || buffer.length === 0) {
    return { valid: false, reason: 'Uploaded file is empty.' };
  }
  const ext = path.extname(filename || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase().trim();

  if (ext === '.png' || mime === 'image/png') {
    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    return isPng
      ? { valid: true }
      : { valid: false, reason: 'File contents do not match a valid PNG signature.' };
  }

  if (ext === '.jpg' || ext === '.jpeg' || mime === 'image/jpeg' || mime === 'image/jpg') {
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    return isJpeg
      ? { valid: true }
      : { valid: false, reason: 'File contents do not match a valid JPEG signature.' };
  }

  if (ext === '.webp' || mime === 'image/webp') {
    const isWebp =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    return isWebp
      ? { valid: true }
      : { valid: false, reason: 'File contents do not match a valid WEBP signature.' };
  }

  if (ext === '.pdf' || mime === 'application/pdf') {
    const isPdf = buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    return isPdf
      ? { valid: true }
      : { valid: false, reason: 'File contents do not match a valid PDF signature.' };
  }

  if (ext === '.eml' || ext === '.txt' || mime === 'message/rfc822' || mime === 'text/plain') {
    const sample = buffer.subarray(0, Math.min(buffer.length, 512));
    if (sample.includes(0x00)) {
      return { valid: false, reason: 'Binary NUL bytes are not allowed in text/email uploads.' };
    }
    return { valid: true };
  }

  return { valid: false, reason: 'Unsupported upload format.' };
}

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
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 8 MB size limit.'
        : `Upload error: ${err.message}`;
    res.status(status).json({ error: message });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Internal server error';
  const status =
    msg.includes('Unsupported file type') ||
    msg.includes('File too large') ||
    msg.includes('signature') ||
    msg.includes('JSON')
      ? 400
      : 500;
  res.status(status).json({ error: msg });
}

export interface AppDependencies {
  analyzeSubmissionWithGemini: typeof defaultAnalyzeSubmissionWithGemini;
  chatWithCopilot: typeof defaultChatWithCopilot;
  inspectDomainDns: typeof defaultInspectDomainDns;
  inspectTlsCertificate: typeof defaultInspectTlsCertificate;
  getProviderHealth: typeof defaultGetProviderHealth;
  queryExternalThreatIntel: typeof defaultQueryExternalThreatIntel;
  rateLimitMaxPerMinute?: number;
}

export function createApp(customDeps: Partial<AppDependencies> = {}) {
  const deps: AppDependencies = {
    analyzeSubmissionWithGemini:
      customDeps.analyzeSubmissionWithGemini ?? defaultAnalyzeSubmissionWithGemini,
    chatWithCopilot: customDeps.chatWithCopilot ?? defaultChatWithCopilot,
    inspectDomainDns: customDeps.inspectDomainDns ?? defaultInspectDomainDns,
    inspectTlsCertificate:
      customDeps.inspectTlsCertificate ?? defaultInspectTlsCertificate,
    getProviderHealth: customDeps.getProviderHealth ?? defaultGetProviderHealth,
    queryExternalThreatIntel:
      customDeps.queryExternalThreatIntel ?? defaultQueryExternalThreatIntel,
    rateLimitMaxPerMinute: customDeps.rateLimitMaxPerMinute ?? 80,
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  // Security headers (iframe-compatible for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(), geolocation=()'
    );
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  // Sliding-window rate limiter with bounded memory pruning
  const rateBucket = new Map<string, number[]>();
  function apiRateLimiter(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const windowMs = 60_000;
    const maxRequests = deps.rateLimitMaxPerMinute ?? 80;

    if (rateBucket.size > 1000) {
      for (const [key, timestamps] of rateBucket.entries()) {
        const recent = timestamps.filter((ts) => now - ts < windowMs);
        if (recent.length === 0) rateBucket.delete(key);
        else rateBucket.set(key, recent);
      }
    }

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

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (isAllowedUploadDescriptor(file.originalname, file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new Error(
            'Unsupported file type or MIME mismatch. Allowed: PNG, JPG, WEBP, PDF, EML, TXT.'
          )
        );
      }
    },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'trustlens-ai',
      version: '1.0.0',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      ...deps.getProviderHealth(),
    });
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
        const sigCheck = validateUploadedFileBuffer(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype
        );
        if (!sigCheck.valid) {
          res.status(400).json({ error: sigCheck.reason || 'Invalid uploaded file.' });
          return;
        }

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
        const dnsInfo = await deps.inspectDomainDns(site.hostname, site.rootDomain);
        const tlsInfo =
          site.protocol === 'https'
            ? await deps.inspectTlsCertificate(site.hostname, dnsInfo.aRecords[0])
            : { checked: false, valid: false, error: 'Non-HTTPS URL' };
        enrichedWebsites.push({
          ...site,
          dns: dnsInfo,
          tls: tlsInfo,
        });
      }

      if (emailInfo?.fromDomain) {
        const domainDns = await deps.inspectDomainDns(
          emailInfo.fromDomain,
          emailInfo.fromDomain
        );
        emailInfo.dnsCheckPerformed = domainDns.checked;
      }

      const urlsToCheck =
        category === 'url' &&
        effectiveText.trim() &&
        deterministic.indicators.urls.length === 0
          ? [effectiveText.trim()]
          : deterministic.indicators.urls;

      const externalIntel = await deps.queryExternalThreatIntel(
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

      const { result: aiResult, modelUsed } = await deps.analyzeSubmissionWithGemini({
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

      const dnsInfo = await deps.inspectDomainDns(lexical.hostname, lexical.rootDomain);
      const tlsInfo =
        lexical.protocol === 'https'
          ? await deps.inspectTlsCertificate(lexical.hostname, dnsInfo.aRecords[0])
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
      const externalIntel = await deps.queryExternalThreatIntel(
        [lexical.normalizedUrl],
        allowExternalIntel
      );

      const { result: aiResult, modelUsed } = await deps.analyzeSubmissionWithGemini({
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
        const sigCheck = validateUploadedFileBuffer(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype
        );
        if (!sigCheck.valid) {
          res.status(400).json({ error: sigCheck.reason || 'Invalid uploaded email file.' });
          return;
        }
        rawContent = req.file.buffer.toString('utf8').slice(0, 60_000);
      }
      if (!rawContent.trim()) {
        res
          .status(400)
          .json({ error: 'Please paste email content/headers or upload an .eml file.' });
        return;
      }

      const emailInfo = parseRawEmailContent(rawContent);
      const deterministic = evaluateDeterministicRules(rawContent, 'email');
      if (emailInfo.fromDomain) {
        const dnsCheck = await deps.inspectDomainDns(
          emailInfo.fromDomain,
          emailInfo.fromDomain
        );
        emailInfo.dnsCheckPerformed = dnsCheck.checked;
      }

      const allowExternalIntel =
        req.body?.allowExternalIntel === true ||
        req.body?.allowExternalIntel === 'true';
      const externalIntel = await deps.queryExternalThreatIntel(
        deterministic.indicators.urls,
        allowExternalIntel
      );

      const { result: aiResult, modelUsed } = await deps.analyzeSubmissionWithGemini({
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
          explanation:
            'The sending server IP is not authorized by the claimed sender domain SPF record.',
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
          explanation:
            'Mismatched sender and reply domains or spoofed brand display names strongly indicate phishing.',
          severity: 'high',
          source: 'local_rule',
        });
      }

      const finalScore = Math.max(
        0,
        Math.min(
          100,
          Math.max(aiResult.risk_score, Math.min(100, deterministic.score + authBonus))
        )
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
      const { result: aiResult, modelUsed } = await deps.analyzeSubmissionWithGemini({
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
      let parsedMessages: unknown = rawMessages;
      if (typeof rawMessages === 'string') {
        try {
          parsedMessages = JSON.parse(rawMessages);
        } catch {
          res.status(400).json({ error: 'Invalid messages JSON payload.' });
          return;
        }
      }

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

      let image: { mimeType: string; base64Data: string } | undefined;
      if (req.file) {
        const sigCheck = validateUploadedFileBuffer(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype
        );
        if (!sigCheck.valid) {
          res.status(400).json({ error: sigCheck.reason || 'Invalid uploaded attachment.' });
          return;
        }
        image = {
          mimeType: req.file.mimetype || 'image/png',
          base64Data: req.file.buffer.toString('base64'),
        };
      }

      const result = await deps.chatWithCopilot({ messages, language, image });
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
      const results: ExternalIntelligenceResult[] =
        await deps.queryExternalThreatIntel(
          [lexical?.normalizedUrl || indicator],
          allowExternalIntel
        );
      const dnsInfo = lexical
        ? await deps.inspectDomainDns(lexical.hostname, lexical.rootDomain)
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

  // Global error handler for Multer/body-parser/unexpected middleware errors
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    handleApiError(err, res);
  });

  return app;
}

export async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const app = createApp();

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

  return app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRUSTLENS AI server listening on http://localhost:${PORT}`);
  });
}

const isDirectEntry =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry && process.env.TRUSTLENS_SKIP_LISTEN !== '1') {
  startServer();
}
