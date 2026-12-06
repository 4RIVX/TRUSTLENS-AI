import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import {
  classifyRiskScore,
  evaluateDeterministicRules,
  extractIndicatorsFromText,
  inspectUrlLexically,
  parseUpiUri,
} from './scamRules';
import { parseRawEmailContent } from './emailParser';
import { detectSensitivePii, redactSensitivePii } from './piiDetector';
import { formatReportSummaryText } from './reportExport';
import {
  clearScanHistory,
  DEFAULT_PRIVACY_SETTINGS,
  deleteScanReport,
  loadPrivacySettings,
  loadScanHistory,
  savePrivacySettings,
  saveScanReport,
} from './storage';
import type { ScanReport } from '../types/trustlens';

// Polyfill browser localStorage cleanly for Node test execution
function installMockLocalStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    },
  });
}

test('detects lookalike brand impersonation URL and extracts indicators', () => {
  const sample =
    'Urgent: Your HDFC KYC is suspended! Verify immediately at https://hdfc-kyc-update.xyz/login or call +91 9876543210.';
  const res = evaluateDeterministicRules(sample, 'sms');
  assert.ok(res.score >= 60, `Expected high score, got ${res.score}`);
  assert.equal(res.indicators.urls[0], 'https://hdfc-kyc-update.xyz/login');
  assert.equal(res.websiteInfo[0]?.lookalikeTarget, 'HDFC Bank');
  assert.equal(res.websiteInfo[0]?.suspiciousTld, true);
  assert.ok(res.indicators.phone_numbers.length >= 1);
});

test('flags URL shorteners, punycode, and direct IP address URLs', () => {
  const shortener = inspectUrlLexically('https://bit.ly/3xClaimNow');
  assert.ok(shortener);
  assert.equal(shortener.isUrlShortener, true);

  const puny = inspectUrlLexically('https://xn--pypal-4ve.com/login');
  assert.ok(puny);
  assert.equal(puny.isPunycode, true);

  const ipUrl = inspectUrlLexically('http://198.51.100.42/verify');
  assert.ok(ipUrl);
  assert.equal(ipUrl.isIpAddress, true);
});

test('does not flag official brand domain as lookalike', () => {
  const official = inspectUrlLexically('https://www.hdfcbank.com/personal/pay');
  assert.ok(official);
  assert.equal(official.lookalikeTarget, null);
  assert.equal(official.isIpAddress, false);
  assert.equal(official.isPunycode, false);
});

test('rejects empty or invalid URL inputs cleanly', () => {
  assert.equal(inspectUrlLexically(''), null);
  assert.equal(inspectUrlLexically('   '), null);
  assert.equal(inspectUrlLexically('http://[::1'), null);
});

test('detects UPI cashback pull scam URI and malformed UPI URI', () => {
  const upi = parseUpiUri(
    'upi://pay?pa=reward-claim99@ybl&pn=Cashback%20Refund&am=4999&tn=Receive%20Cashback'
  );
  assert.ok(upi);
  assert.equal(upi.isCollectOrMandateRisk, true);
  assert.equal(upi.am, '4999');
  assert.ok(upi.warnings.length >= 2);

  assert.equal(parseUpiUri('https://example.com'), null);
});

test('jsQR module safely handles blank RGBA frame without throwing', () => {
  const blankFrame = new Uint8ClampedArray(64 * 64 * 4);
  const result = jsQR(blankFrame, 64, 64);
  assert.equal(result, null);
});

test('detects digital arrest & AnyDesk social engineering patterns', () => {
  const msg =
    'CBI Cyber Police: A warrant is issued against your Aadhaar. Stay on WhatsApp video call for digital arrest verification and install AnyDesk immediately.';
  const res = evaluateDeterministicRules(msg, 'whatsapp');
  assert.ok(res.score >= 70);
  assert.ok(res.socialEngineering.length >= 2);
});

test('classifies risk scores into expected bands accurately at boundaries', () => {
  assert.deepEqual(classifyRiskScore(0), { risk_level: 'low', verdict: 'likely_safe' });
  assert.deepEqual(classifyRiskScore(29), { risk_level: 'low', verdict: 'likely_safe' });
  assert.deepEqual(classifyRiskScore(30), { risk_level: 'medium', verdict: 'suspicious' });
  assert.deepEqual(classifyRiskScore(59), { risk_level: 'medium', verdict: 'suspicious' });
  assert.deepEqual(classifyRiskScore(60), { risk_level: 'high', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(79), { risk_level: 'high', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(80), { risk_level: 'critical', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(100), { risk_level: 'critical', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(0, true), { risk_level: 'unknown', verdict: 'insufficient_evidence' });
});

test('parses raw email headers and catches display-name/Reply-To spoofing & attachments', () => {
  const rawEmail = [
    'From: "HDFC Bank Alert" <support@mail-alerts-verify.xyz>',
    'Reply-To: claim-desk@gmail.com',
    'Return-Path: <bounce@unknown-sender.top>',
    'Subject: Account Suspended',
    'Authentication-Results: mx.google.com; spf=fail; dkim=none; dmarc=fail',
    'Received: from unknown (192.0.2.5) by mx.example.com',
    'Content-Disposition: attachment; filename="KYC_Form.apk"',
    '',
    'Click here to update KYC.',
  ].join('\n');

  const parsed = parseRawEmailContent(rawEmail);
  assert.equal(parsed.spf, 'fail');
  assert.equal(parsed.dkim, 'none');
  assert.equal(parsed.dmarc, 'fail');
  assert.equal(parsed.domainMismatch, true);
  assert.ok(parsed.mismatchDetails.length >= 2);
  assert.deepEqual(parsed.attachmentNames, ['KYC_Form.apk']);
  assert.equal(parsed.receivedHops.length, 1);
});

test('detects and redacts sensitive PII without mutating non-PII text', () => {
  const text =
    'My OTP is 482910 and my Aadhaar 4512 8891 2234 was requested. Order total: 1499.';
  const findings = detectSensitivePii(text);
  assert.ok(findings.some((f) => f.type === 'otp'));
  assert.ok(findings.some((f) => f.type === 'aadhaar'));
  const redacted = redactSensitivePii(text);
  assert.ok(redacted.includes('[REDACTED_OTP]'));
  assert.ok(redacted.includes('[REDACTED_AADHAAR]'));
  assert.ok(redacted.includes('Order total: 1499.'));
  assert.ok(!redacted.includes('482910'));
});

test('extracts UPI IDs separately from standard emails', () => {
  const indicators = extractIndicatorsFromText(
    'Send ₹500 to merchant@okicici or email help@example.com'
  );
  assert.deepEqual(indicators.upi_ids, ['merchant@okicici']);
  assert.deepEqual(indicators.emails, ['help@example.com']);
});

test('scan history storage enforces privacy snippet setting and CRUD lifecycle', () => {
  installMockLocalStorage();
  clearScanHistory();

  const sampleReport: ScanReport = {
    id: 'tl_test_1',
    createdAt: '2026-12-06T00:00:00.000Z',
    submissionType: 'sms',
    submissionLabel: 'Test KYC SMS',
    verdict: 'likely_scam',
    risk_score: 86,
    risk_level: 'critical',
    confidence: 'high',
    analysis_type: 'ai_analysis',
    summary: 'Brand impersonation SMS attempting credential theft.',
    scam_category: 'Banking KYC Phishing',
    attacker_objective: 'Harvest login credentials',
    red_flags: [
      {
        title: 'Lookalike Domain',
        evidence: 'hdfc-kyc.xyz',
        explanation: 'Unofficial domain pretending to be HDFC.',
        severity: 'critical',
        source: 'local_rule',
      },
    ],
    indicators: {
      urls: ['https://hdfc-kyc.xyz'],
      domains: ['hdfc-kyc.xyz'],
      emails: [],
      phone_numbers: [],
      upi_ids: [],
      keywords: ['kyc'],
    },
    external_intelligence: [],
    recommended_actions: ['Ignore the message'],
    things_to_avoid: ['Do not click the link'],
    verification_steps: ['Check official bank app'],
    limitations: ['Heuristic check'],
  };

  // Default privacy setting suppresses original snippet retention
  saveScanReport(sampleReport, DEFAULT_PRIVACY_SETTINGS, 'Secret text snippet');
  let history = loadScanHistory();
  assert.equal(history.length, 1);
  assert.equal(history[0].savedSnippet, undefined);

  // Enabling retention persists clipped snippet
  saveScanReport(
    { ...sampleReport, id: 'tl_test_2' },
    { ...DEFAULT_PRIVACY_SETTINGS, saveOriginalSnippetInHistory: true },
    'Retained snippet'
  );
  history = loadScanHistory();
  assert.equal(history.length, 2);
  assert.equal(history[0].savedSnippet, 'Retained snippet');

  deleteScanReport('tl_test_1');
  assert.equal(loadScanHistory().length, 1);

  clearScanHistory();
  assert.equal(loadScanHistory().length, 0);

  savePrivacySettings({ ...DEFAULT_PRIVACY_SETTINGS, preferredLanguage: 'hi' });
  assert.equal(loadPrivacySettings().preferredLanguage, 'hi');
});

test('formats human-readable report summary text cleanly', () => {
  const summary = formatReportSummaryText({
    id: 'tl_fmt_1',
    createdAt: '2026-12-06T12:00:00.000Z',
    submissionType: 'url',
    submissionLabel: 'example.xyz',
    verdict: 'suspicious',
    risk_score: 52,
    risk_level: 'medium',
    confidence: 'medium',
    analysis_type: 'ai_analysis',
    summary: 'Suspicious newly formed URL.',
    scam_category: 'Suspicious Link',
    attacker_objective: 'Potential phishing',
    red_flags: [
      {
        title: 'Suspicious TLD',
        evidence: 'example.xyz',
        explanation: 'High-abuse TLD',
        severity: 'medium',
      },
    ],
    indicators: {
      urls: [],
      domains: [],
      emails: [],
      phone_numbers: [],
      upi_ids: [],
      keywords: [],
    },
    external_intelligence: [],
    recommended_actions: ['Do not enter credentials'],
    things_to_avoid: [],
    verification_steps: [],
    limitations: [],
  });
  assert.ok(summary.includes('TRUSTLENS AI — INVESTIGATION REPORT'));
  assert.ok(summary.includes('52/100'));
  assert.ok(summary.includes('1930'));
});
