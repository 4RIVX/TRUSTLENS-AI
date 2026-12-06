export type ScanCategory =
  | 'url'
  | 'sms'
  | 'whatsapp'
  | 'email'
  | 'social_message'
  | 'instagram_ad'
  | 'facebook_ad'
  | 'shopping_offer'
  | 'job_offer'
  | 'investment'
  | 'loan_offer'
  | 'screenshot'
  | 'image'
  | 'qr_code'
  | 'pdf'
  | 'phone_number'
  | 'upi_payment'
  | 'email_headers';

export type VerdictType =
  | 'likely_scam'
  | 'suspicious'
  | 'likely_safe'
  | 'insufficient_evidence';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical' | 'unknown';
export type ConfidenceLevel = 'low' | 'medium' | 'high';
export type AnalysisType =
  | 'ai_analysis'
  | 'live_intelligence'
  | 'combined'
  | 'heuristic_only';

export type EvidenceSource = 'ai_inference' | 'local_rule' | 'external_intel';

export interface RedFlag {
  title: string;
  evidence: string;
  explanation: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source?: EvidenceSource;
}

export interface ExtractedIndicators {
  urls: string[];
  domains: string[];
  emails: string[];
  phone_numbers: string[];
  upi_ids: string[];
  keywords: string[];
}

export interface ExternalIntelligenceResult {
  provider: string;
  status:
    | 'matched'
    | 'clean'
    | 'unconfigured'
    | 'error'
    | 'skipped_consent'
    | 'queued';
  available: boolean;
  detail: string;
  referenceUrl?: string;
  checkedAt?: string;
  findings?: Record<string, unknown>;
}

export interface WebsiteTechnicalInfo {
  normalizedUrl: string;
  hostname: string;
  subdomain: string;
  rootDomain: string;
  protocol: string;
  port: string;
  path: string;
  queryParams: Array<{ key: string; value: string }>;
  isIpAddress: boolean;
  isPunycode: boolean;
  hasSuspiciousChars: boolean;
  isUrlShortener: boolean;
  lookalikeTarget: string | null;
  suspiciousTld: boolean;
  dns?: {
    checked: boolean;
    aRecords: string[];
    mxRecords: string[];
    txtRecords: string[];
    spfPresent: boolean;
    dmarcPresent: boolean;
    error?: string;
  };
  tls?: {
    checked: boolean;
    valid: boolean;
    issuer?: string;
    subject?: string;
    validFrom?: string;
    validTo?: string;
    protocol?: string;
    error?: string;
  };
}

export type EmailAuthStatus =
  | 'pass'
  | 'fail'
  | 'softfail'
  | 'neutral'
  | 'none'
  | 'unknown';

export interface EmailForensicsInfo {
  from?: string;
  fromDomain?: string;
  displayName?: string;
  replyTo?: string;
  replyToDomain?: string;
  returnPath?: string;
  returnPathDomain?: string;
  subject?: string;
  spf: EmailAuthStatus;
  dkim: EmailAuthStatus;
  dmarc: EmailAuthStatus;
  authenticationResultsRaw?: string;
  domainMismatch: boolean;
  mismatchDetails: string[];
  receivedHops: string[];
  attachmentNames: string[];
  headerSource: 'header_parsed';
  dnsCheckPerformed: boolean;
}

export interface UpiParsedInfo {
  rawUri: string;
  pa?: string;
  pn?: string;
  am?: string;
  tn?: string;
  mc?: string;
  tr?: string;
  mode?: string;
  isCollectOrMandateRisk: boolean;
  warnings: string[];
}

export interface SocialEngineeringPattern {
  technique: string;
  description: string;
  evidence: string;
}

export interface ScanReport {
  id: string;
  createdAt: string;
  submissionType: ScanCategory;
  submissionLabel: string;
  verdict: VerdictType;
  risk_score: number;
  risk_level: RiskLevel;
  confidence: ConfidenceLevel;
  analysis_type: AnalysisType;
  summary: string;
  scam_category: string;
  attacker_objective: string;
  red_flags: RedFlag[];
  indicators: ExtractedIndicators;
  external_intelligence: ExternalIntelligenceResult[];
  recommended_actions: string[];
  things_to_avoid: string[];
  verification_steps: string[];
  limitations: string[];
  social_engineering?: SocialEngineeringPattern[];
  website_info?: WebsiteTechnicalInfo[];
  email_info?: EmailForensicsInfo;
  upi_info?: UpiParsedInfo;
  isSampleReport?: boolean;
  savedSnippet?: string;
  modelUsed?: string;
}

export interface PiiFinding {
  type:
    | 'otp'
    | 'card_number'
    | 'aadhaar'
    | 'bank_account'
    | 'phone'
    | 'email'
    | 'password_hint';
  label: string;
  count: number;
  preview: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language?: 'en' | 'ta' | 'hi';
  imagePreview?: string;
}

export interface ProviderHealthStatus {
  geminiConfigured: boolean;
  geminiModel: string;
  providers: {
    googleWebRisk: boolean;
    urlscan: boolean;
    phishtank: boolean;
    virustotal: boolean;
  };
}

export interface PrivacySettings {
  saveOriginalSnippetInHistory: boolean;
  autoRedactPiiBeforeSend: boolean;
  requireConsentForExternalIntel: boolean;
  defaultExternalIntelConsent: boolean;
  preferredLanguage: 'en' | 'ta' | 'hi';
}

export type AppRoute =
  | 'landing'
  | 'overview'
  | 'scanner'
  | 'copilot'
  | 'website'
  | 'messages'
  | 'email'
  | 'qr'
  | 'identity'
  | 'intel'
  | 'history'
  | 'awareness'
  | 'emergency'
  | 'settings'
  | 'report';
