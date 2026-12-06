import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyRiskScore,
  evaluateDeterministicRules,
  extractIndicatorsFromText,
  inspectUrlLexically,
  parseUpiUri,
} from './scamRules';
import { parseRawEmailContent } from './emailParser';
import { detectSensitivePii, redactSensitivePii } from './piiDetector';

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

test('does not flag official brand domain as lookalike', () => {
  const official = inspectUrlLexically('https://www.hdfcbank.com/personal/pay');
  assert.ok(official);
  assert.equal(official.lookalikeTarget, null);
  assert.equal(official.isIpAddress, false);
  assert.equal(official.isPunycode, false);
});

test('detects UPI cashback pull scam URI', () => {
  const upi = parseUpiUri(
    'upi://pay?pa=reward-claim99@ybl&pn=Cashback%20Refund&am=4999&tn=Receive%20Cashback'
  );
  assert.ok(upi);
  assert.equal(upi.isCollectOrMandateRisk, true);
  assert.equal(upi.am, '4999');
  assert.ok(upi.warnings.length >= 2);
});

test('detects digital arrest & AnyDesk social engineering patterns', () => {
  const msg =
    'CBI Cyber Police: A warrant is issued against your Aadhaar. Stay on WhatsApp video call for digital arrest verification and install AnyDesk immediately.';
  const res = evaluateDeterministicRules(msg, 'whatsapp');
  assert.ok(res.score >= 70);
  assert.ok(res.socialEngineering.length >= 2);
});

test('classifies risk scores into expected bands', () => {
  assert.deepEqual(classifyRiskScore(10), { risk_level: 'low', verdict: 'likely_safe' });
  assert.deepEqual(classifyRiskScore(45), { risk_level: 'medium', verdict: 'suspicious' });
  assert.deepEqual(classifyRiskScore(72), { risk_level: 'high', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(90), { risk_level: 'critical', verdict: 'likely_scam' });
  assert.deepEqual(classifyRiskScore(0, true), { risk_level: 'unknown', verdict: 'insufficient_evidence' });
});

test('parses raw email headers and catches display-name/Reply-To spoofing', () => {
  const rawEmail = [
    'From: "HDFC Bank Alert" <support@mail-alerts-verify.xyz>',
    'Reply-To: claim-desk@gmail.com',
    'Return-Path: <bounce@unknown-sender.top>',
    'Subject: Account Suspended',
    'Authentication-Results: mx.google.com; spf=fail; dkim=none; dmarc=fail',
    'Received: from unknown (192.0.2.5) by mx.example.com',
    '',
    'Click here to update KYC.',
  ].join('\n');

  const parsed = parseRawEmailContent(rawEmail);
  assert.equal(parsed.spf, 'fail');
  assert.equal(parsed.dkim, 'none');
  assert.equal(parsed.dmarc, 'fail');
  assert.equal(parsed.domainMismatch, true);
  assert.ok(parsed.mismatchDetails.length >= 2);
});

test('detects and redacts sensitive PII without mutating non-PII text', () => {
  const text = 'My OTP is 482910 and my Aadhaar 4512 8891 2234 was requested.';
  const findings = detectSensitivePii(text);
  assert.ok(findings.some((f) => f.type === 'otp'));
  assert.ok(findings.some((f) => f.type === 'aadhaar'));
  const redacted = redactSensitivePii(text);
  assert.ok(redacted.includes('[REDACTED_OTP]'));
  assert.ok(redacted.includes('[REDACTED_AADHAAR]'));
  assert.ok(!redacted.includes('482910'));
});

test('extracts UPI IDs separately from standard emails', () => {
  const indicators = extractIndicatorsFromText(
    'Send ₹500 to merchant@okicici or email help@example.com'
  );
  assert.deepEqual(indicators.upi_ids, ['merchant@okicici']);
  assert.deepEqual(indicators.emails, ['help@example.com']);
});
