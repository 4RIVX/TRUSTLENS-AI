import type {
  ExtractedIndicators,
  RedFlag,
  RiskLevel,
  ScanCategory,
  SocialEngineeringPattern,
  UpiParsedInfo,
  VerdictType,
  WebsiteTechnicalInfo,
} from '../types/trustlens';

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
  'v.gd',
  's.id',
]);

const SUSPICIOUS_TLDS = new Set([
  '.xyz',
  '.top',
  '.click',
  '.link',
  '.gq',
  '.ml',
  '.tk',
  '.cf',
  '.ga',
  '.buzz',
  '.cam',
  '.club',
  '.loan',
  '.work',
  '.support',
  '.icu',
  '.online',
  '.site',
]);

const KNOWN_BRANDS: Array<{ brand: string; officialDomains: string[] }> = [
  { brand: 'HDFC Bank', officialDomains: ['hdfcbank.com', 'hdfc.com'] },
  { brand: 'SBI', officialDomains: ['sbi.co.in', 'onlinesbi.sbi', 'statebankofindia.com'] },
  { brand: 'ICICI Bank', officialDomains: ['icicibank.com'] },
  { brand: 'Axis Bank', officialDomains: ['axisbank.com'] },
  { brand: 'Kotak Mahindra', officialDomains: ['kotak.com'] },
  { brand: 'Google Pay / GPay', officialDomains: ['pay.google.com', 'google.com'] },
  { brand: 'PhonePe', officialDomains: ['phonepe.com'] },
  { brand: 'Paytm', officialDomains: ['paytm.com', 'paytmbank.com'] },
  { brand: 'Amazon', officialDomains: ['amazon.in', 'amazon.com'] },
  { brand: 'Flipkart', officialDomains: ['flipkart.com'] },
  { brand: 'India Post', officialDomains: ['indiapost.gov.in'] },
  { brand: 'TRAI', officialDomains: ['trai.gov.in'] },
  { brand: 'RBI', officialDomains: ['rbi.org.in'] },
  { brand: 'Income Tax India', officialDomains: ['incometax.gov.in'] },
  { brand: 'UIDAI / Aadhaar', officialDomains: ['uidai.gov.in'] },
  { brand: 'WhatsApp', officialDomains: ['whatsapp.com'] },
  { brand: 'PayPal', officialDomains: ['paypal.com'] },
  { brand: 'Microsoft', officialDomains: ['microsoft.com', 'live.com'] },
  { brand: 'Apple', officialDomains: ['apple.com', 'icloud.com'] },
];

const BRAND_KEYWORDS: Array<{ keyword: string; brand: string }> = [
  { keyword: 'hdfc', brand: 'HDFC Bank' },
  { keyword: 'sbi', brand: 'SBI' },
  { keyword: 'onlinesbi', brand: 'SBI' },
  { keyword: 'icici', brand: 'ICICI Bank' },
  { keyword: 'axisbank', brand: 'Axis Bank' },
  { keyword: 'kotak', brand: 'Kotak Mahindra' },
  { keyword: 'gpay', brand: 'Google Pay / GPay' },
  { keyword: 'phonepe', brand: 'PhonePe' },
  { keyword: 'paytm', brand: 'Paytm' },
  { keyword: 'amazon', brand: 'Amazon' },
  { keyword: 'flipkart', brand: 'Flipkart' },
  { keyword: 'indiapost', brand: 'India Post' },
  { keyword: 'trai', brand: 'TRAI' },
  { keyword: 'rbi', brand: 'RBI' },
  { keyword: 'incometax', brand: 'Income Tax India' },
  { keyword: 'uidai', brand: 'UIDAI / Aadhaar' },
  { keyword: 'aadhaar', brand: 'UIDAI / Aadhaar' },
  { keyword: 'whatsapp', brand: 'WhatsApp' },
  { keyword: 'paypal', brand: 'PayPal' },
  { keyword: 'microsoft', brand: 'Microsoft' },
  { keyword: 'apple', brand: 'Apple' },
];

export function extractIndicatorsFromText(text: string): ExtractedIndicators {
  if (!text) {
    return {
      urls: [],
      domains: [],
      emails: [],
      phone_numbers: [],
      upi_ids: [],
      keywords: [],
    };
  }

  const urlRegex = /\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi;
  const rawUrls = text.match(urlRegex) ?? [];
  const urls = Array.from(
    new Set(
      rawUrls.map((u) => u.replace(/[.,;!?]+$/, ''))
    )
  );

  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  const emails = Array.from(new Set(text.match(emailRegex) ?? []));

  // UPI IDs look like name@handle where handle does not have a TLD dot
  const upiRegex = /\b[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}(?![.\w])/g;
  const rawUpis = text.match(upiRegex) ?? [];
  const emailSet = new Set(emails.map((e) => e.toLowerCase()));
  const upi_ids = Array.from(
    new Set(
      rawUpis.filter((candidate) => !emailSet.has(candidate.toLowerCase()))
    )
  );

  const phoneRegex = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{5}[\s-]?\d{5}\b|\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
  const phone_numbers = Array.from(
    new Set((text.match(phoneRegex) ?? []).map((p) => p.trim()))
  );

  const domainsSet = new Set<string>();
  for (const u of urls) {
    try {
      const normalized = u.startsWith('http') ? u : `https://${u}`;
      const parsed = new URL(normalized);
      domainsSet.add(parsed.hostname.toLowerCase());
    } catch {
      // ignore malformed URL
    }
  }
  for (const e of emails) {
    const parts = e.split('@');
    if (parts[1]) domainsSet.add(parts[1].toLowerCase());
  }

  const keywordMatches: string[] = [];
  const lower = text.toLowerCase();
  const triggerTerms = [
    'otp',
    'upi pin',
    'kyc',
    'suspended',
    'blocked',
    'urgent',
    'immediately',
    'verify now',
    'digital arrest',
    'cbi',
    'customs',
    'trai',
    'electricity',
    'disconnect',
    'lottery',
    'prize',
    'guaranteed return',
    'apk',
    'anydesk',
    'teamviewer',
    'quicksupport',
    'rustdesk',
    'claim reward',
    'registration fee',
    'processing fee',
  ];
  for (const term of triggerTerms) {
    if (lower.includes(term)) {
      keywordMatches.push(term);
    }
  }

  return {
    urls,
    domains: Array.from(domainsSet),
    emails,
    phone_numbers,
    upi_ids,
    keywords: keywordMatches,
  };
}

export function inspectUrlLexically(rawUrl: string): WebsiteTechnicalInfo | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const hostname = parsed.hostname.toLowerCase();
    const labels = hostname.split('.');
    const rootDomain =
      labels.length >= 2 ? labels.slice(-2).join('.') : hostname;
    const subdomain =
      labels.length > 2 ? labels.slice(0, -2).join('.') : '';

    const isIpAddress =
      /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':');
    const isPunycode = hostname.includes('xn--');
    const hasSuspiciousChars =
      trimmed.includes('@') ||
      /[^\x20-\x7E]/.test(trimmed) ||
      (hostname.match(/-/g)?.length ?? 0) >= 3;
    const isUrlShortener =
      URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(rootDomain);
    const suspiciousTld = Array.from(SUSPICIOUS_TLDS).some((tld) =>
      hostname.endsWith(tld)
    );

    let lookalikeTarget: string | null = null;
    const flatHost = hostname.replace(/[-_.]/g, '');
    for (const { keyword, brand } of BRAND_KEYWORDS) {
      if (flatHost.includes(keyword)) {
        const brandEntry = KNOWN_BRANDS.find((b) => b.brand === brand);
        const isOfficial = brandEntry?.officialDomains.some(
          (d) => hostname === d || hostname.endsWith(`.${d}`)
        );
        if (!isOfficial) {
          lookalikeTarget = brand;
          break;
        }
      }
    }

    const queryParams: Array<{ key: string; value: string }> = [];
    parsed.searchParams.forEach((value, key) => {
      queryParams.push({ key, value });
    });

    return {
      normalizedUrl: parsed.toString(),
      hostname,
      subdomain,
      rootDomain,
      protocol: parsed.protocol.replace(':', ''),
      port: parsed.port || (parsed.protocol === 'https:' ? '443' : '80'),
      path: parsed.pathname || '/',
      queryParams,
      isIpAddress,
      isPunycode,
      hasSuspiciousChars,
      isUrlShortener,
      lookalikeTarget,
      suspiciousTld,
    };
  } catch {
    return null;
  }
}

export function parseUpiUri(raw: string): UpiParsedInfo | null {
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().startsWith('upi://')) {
    return null;
  }
  try {
    const queryIndex = trimmed.indexOf('?');
    const params = new URLSearchParams(
      queryIndex >= 0 ? trimmed.slice(queryIndex + 1) : ''
    );
    const pa = params.get('pa') ?? undefined;
    const pn = params.get('pn') ?? undefined;
    const am = params.get('am') ?? undefined;
    const tn = params.get('tn') ?? undefined;
    const mc = params.get('mc') ?? undefined;
    const tr = params.get('tr') ?? undefined;
    const mode = params.get('mode') ?? undefined;

    const warnings: string[] = [];
    const lowerAll = `${pa ?? ''} ${pn ?? ''} ${tn ?? ''} ${trimmed}`.toLowerCase();

    if (am) {
      warnings.push(
        `Pre-filled payment amount (${am}) detected. Never scan a QR code or enter your UPI PIN to "receive" money.`
      );
    } else {
      warnings.push(
        'Any UPI QR or payment link requiring your UPI PIN deducts money from your account; receiving money never requires a UPI PIN.'
      );
    }

    if (/cashback|refund|reward|lottery|prize|claim|receive|credit/i.test(lowerAll)) {
      warnings.push(
        'Payee name or transaction note mentions cashback/refund/prize—a classic UPI pull-scam pretext.'
      );
    }

    const isCollectOrMandateRisk =
      trimmed.toLowerCase().includes('upi://mandate') ||
      trimmed.toLowerCase().includes('upi://collect') ||
      Boolean(am && /refund|cashback|prize|kyc/i.test(lowerAll));

    return {
      rawUri: trimmed,
      pa,
      pn,
      am,
      tn,
      mc,
      tr,
      mode,
      isCollectOrMandateRisk,
      warnings,
    };
  } catch {
    return {
      rawUri: trimmed,
      isCollectOrMandateRisk: true,
      warnings: ['Malformed UPI URI structure detected.'],
    };
  }
}

export interface DeterministicRuleResult {
  score: number;
  redFlags: RedFlag[];
  socialEngineering: SocialEngineeringPattern[];
  indicators: ExtractedIndicators;
  websiteInfo: WebsiteTechnicalInfo[];
  upiInfo?: UpiParsedInfo;
}

export function evaluateDeterministicRules(
  content: string,
  category: ScanCategory
): DeterministicRuleResult {
  const indicators = extractIndicatorsFromText(content);
  const redFlags: RedFlag[] = [];
  const socialEngineering: SocialEngineeringPattern[] = [];
  const websiteInfo: WebsiteTechnicalInfo[] = [];
  let score = 0;

  const lower = content.toLowerCase();

  // Check UPI URI if present
  let upiInfo: UpiParsedInfo | undefined;
  const upiUriMatch = content.match(/upi:\/\/[^\s<>"')]+/i);
  if (upiUriMatch) {
    const parsedUpi = parseUpiUri(upiUriMatch[0]);
    if (parsedUpi) {
      upiInfo = parsedUpi;
      if (parsedUpi.isCollectOrMandateRisk) {
        score += 38;
        redFlags.push({
          title: 'Suspicious UPI Collect / Refund Pretext',
          evidence: parsedUpi.rawUri.slice(0, 120),
          explanation:
            'UPI payment links or QR codes that mention refunds, cashbacks, or mandates trick victims into authorizing outgoing transfers.',
          severity: 'high',
          source: 'local_rule',
        });
      }
    }
  }

  // Inspect all URLs
  for (const url of indicators.urls) {
    const info = inspectUrlLexically(url);
    if (info) {
      websiteInfo.push(info);
      if (info.lookalikeTarget) {
        score += 36;
        redFlags.push({
          title: `Potential ${info.lookalikeTarget} Brand Impersonation Domain`,
          evidence: info.hostname,
          explanation: `The domain "${info.hostname}" references "${info.lookalikeTarget}" but does not match its verified official domain.`,
          severity: 'critical',
          source: 'local_rule',
        });
      }
      if (info.isIpAddress) {
        score += 30;
        redFlags.push({
          title: 'Direct IP Address URL',
          evidence: info.hostname,
          explanation:
            'Legitimate consumer banks and services rarely host customer portals on raw IP addresses.',
          severity: 'high',
          source: 'local_rule',
        });
      }
      if (info.isPunycode) {
        score += 28;
        redFlags.push({
          title: 'Internationalized / Punycode Domain (Homograph Risk)',
          evidence: info.hostname,
          explanation:
            'Punycode (xn--) domains can visually mimic trusted brand spellings using lookalike Unicode characters.',
          severity: 'high',
          source: 'local_rule',
        });
      }
      if (info.isUrlShortener) {
        score += 18;
        redFlags.push({
          title: 'Obfuscated Link via URL Shortener',
          evidence: info.hostname,
          explanation:
            'URL shorteners hide the final destination domain until clicked, which is common in SMS and WhatsApp phishing.',
          severity: 'medium',
          source: 'local_rule',
        });
      }
      if (info.suspiciousTld) {
        score += 14;
        redFlags.push({
          title: 'High-Abuse Top-Level Domain',
          evidence: info.hostname,
          explanation:
            'This domain uses a low-cost or frequently abused TLD commonly seen in disposable phishing campaigns.',
          severity: 'medium',
          source: 'local_rule',
        });
      }
      if (info.hasSuspiciousChars) {
        score += 16;
        redFlags.push({
          title: 'Suspicious URL Structure or Excessive Hyphens',
          evidence: info.normalizedUrl.slice(0, 120),
          explanation:
            'Excessive hyphens, embedded credentials (@), or non-ASCII characters are frequent phishing indicators.',
          severity: 'medium',
          source: 'local_rule',
        });
      }
    }
  }

  // Credential / OTP / UPI PIN harvesting
  if (
    /\b(share|enter|send|verify|confirm|submit)\b.{0,30}\b(otp|upi pin|mpin|cvv|atm pin|password|netbanking)\b/i.test(
      content
    ) ||
    /\b(otp|upi pin)\b.{0,20}\b(required|share|verify|enter)\b/i.test(content)
  ) {
    score += 35;
    redFlags.push({
      title: 'OTP / UPI PIN / Credential Harvesting Request',
      evidence: content.match(/.{0,30}(?:otp|upi pin|mpin|cvv|password).{0,30}/i)?.[0]?.trim() ?? 'Credential request',
      explanation:
        'Banks, UPI apps, and government agencies never ask you to share OTPs, UPI PINs, or CVVs via messages, calls, or links.',
      severity: 'critical',
      source: 'local_rule',
    });
    socialEngineering.push({
      technique: 'Credential & Authentication Harvesting',
      description: 'Coerces the victim into revealing one-time passcodes or payment PINs.',
      evidence: 'Requests OTP, UPI PIN, or banking credentials',
    });
  }

  // Remote access / Unknown APK
  if (
    /\b(anydesk|teamviewer|quicksupport|rustdesk|ammyy|screen.?shar(?:e|ing)|\.apk\b|download apk)\b/i.test(
      content
    )
  ) {
    score += 38;
    redFlags.push({
      title: 'Remote-Access App or Sideloaded APK Request',
      evidence:
        content.match(/\b(anydesk|teamviewer|quicksupport|rustdesk|[^\s]+\.apk|download apk|screen.?shar\w*)\b/i)?.[0] ??
        'Remote-access/APK reference',
      explanation:
        'Scammers ask victims to install remote-access tools or unknown Android APKs to hijack banking sessions and intercept SMS OTPs.',
      severity: 'critical',
      source: 'local_rule',
    });
    socialEngineering.push({
      technique: 'Device Takeover via Remote Access / Malware APK',
      description: 'Attempts to gain full control over the victim phone or desktop.',
      evidence: 'References remote-access tools or sideloaded APK files',
    });
  }

  // Digital arrest / Authority impersonation (India-specific)
  if (
    /\b(digital arrest|cbi|ncb|ed officer|cyber police|trai|mumbai police|customs|parcel seized|drugs found|aadhaar misused|warrant issued)\b/i.test(
      content
    ) &&
    /\b(video call|skype|whatsapp|transfer|fine|bail|verify|block|disconnect|arrest)\b/i.test(
      content
    )
  ) {
    score += 40;
    redFlags.push({
      title: 'Authority Impersonation / "Digital Arrest" Indicators',
      evidence:
        content.match(/.{0,25}(?:digital arrest|cbi|trai|customs|cyber police|warrant).{0,25}/i)?.[0]?.trim() ??
        'Law enforcement / regulator threat',
      explanation:
        'Indian law enforcement and regulators never conduct "digital arrests" over WhatsApp/Skype video calls or demand money transfers to clear charges.',
      severity: 'critical',
      source: 'local_rule',
    });
    socialEngineering.push({
      technique: 'Authority Intimidation ("Digital Arrest" / Regulator Threat)',
      description: 'Uses fear of legal action, arrest, or SIM disconnection to force compliance.',
      evidence: 'Invokes law enforcement, customs, or TRAI with urgent punitive action',
    });
  }

  // KYC / Account Suspension / Electricity disconnection
  if (
    /\b(kyc|pan card|account|sim|electricity|power supply|meter)\b.{0,40}\b(suspend\w*|block\w*|deactivat\w*|expir\w*|disconnect\w*|hold|freez\w*|update immediately)\b/i.test(
      content
    )
  ) {
    score += 26;
    redFlags.push({
      title: 'Urgent Account / Utility / KYC Suspension Threat',
      evidence:
        content.match(/.{0,25}(?:suspend|block|deactivat|disconnect|kyc).{0,35}/i)?.[0]?.trim() ??
        'Suspension threat',
      explanation:
        'Creating artificial panic about immediate service or bank account suspension pressures victims into clicking unverified links.',
      severity: 'high',
      source: 'local_rule',
    });
    socialEngineering.push({
      technique: 'Fear & Artificial Urgency',
      description: 'Pressures immediate action before the victim can verify through official channels.',
      evidence: 'Threatens imminent account, SIM, or electricity cutoff',
    });
  }

  // Guaranteed investment / fake job advance fee
  if (
    /\b(guaranteed return|double your money|daily profit|vip trading|telegram group|whatsapp group|part.?time job|like youtube|subscribe and earn|registration fee|security deposit)\b/i.test(
      content
    )
  ) {
    score += 28;
    redFlags.push({
      title: 'Unrealistic Financial Return or Advance-Fee Pattern',
      evidence:
        content.match(/.{0,25}(?:guaranteed|daily profit|part.?time job|registration fee|vip trading).{0,25}/i)?.[0]?.trim() ??
        'Financial lure',
      explanation:
        'Promises of guaranteed trading profits, paid social-media task jobs, or upfront job deposits are classic financial fraud patterns.',
      severity: 'high',
      source: 'local_rule',
    });
    socialEngineering.push({
      technique: 'Greed & Advance-Fee Manipulation',
      description: 'Lures victims with risk-free returns or easy tasks before extracting upfront payments.',
      evidence: 'Promises guaranteed profit or requests fees for earnings',
    });
  }

  // Lottery / Prize / Cashback
  if (
    /\b(won|winner|congratulations|lottery|jackpot|lucky draw|claim prize|unclaimed reward)\b/i.test(
      lower
    )
  ) {
    score += 24;
    redFlags.push({
      title: 'Unsolicited Prize or Lottery Claim',
      evidence:
        content.match(/.{0,20}(?:won|winner|lottery|jackpot|lucky draw|claim prize).{0,25}/i)?.[0]?.trim() ??
        'Prize lure',
      explanation:
        'Unsolicited prize notifications are frequently used to collect processing fees or steal banking credentials.',
      severity: 'high',
      source: 'local_rule',
    });
  }

  // Check category-specific insufficient content
  const clampedScore = Math.max(0, Math.min(100, score));

  if (category === 'phone_number' && redFlags.length === 0 && content.trim().length < 25) {
    return {
      score: 15,
      redFlags,
      socialEngineering,
      indicators,
      websiteInfo,
      upiInfo,
    };
  }

  return {
    score: clampedScore,
    redFlags,
    socialEngineering,
    indicators,
    websiteInfo,
    upiInfo,
  };
}

export function classifyRiskScore(
  score: number,
  insufficientEvidence = false
): { risk_level: RiskLevel; verdict: VerdictType } {
  if (insufficientEvidence) {
    return { risk_level: 'unknown', verdict: 'insufficient_evidence' };
  }
  if (score >= 80) {
    return { risk_level: 'critical', verdict: 'likely_scam' };
  }
  if (score >= 60) {
    return { risk_level: 'high', verdict: 'likely_scam' };
  }
  if (score >= 30) {
    return { risk_level: 'medium', verdict: 'suspicious' };
  }
  return { risk_level: 'low', verdict: 'likely_safe' };
}
