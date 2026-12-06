import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectDomainDns,
  inspectTlsCertificate,
  isPrivateOrReservedIp,
  isSafePublicHostname,
} from './dnsInspector.ts';
import {
  isPublicIntelTargetUrl,
  queryExternalThreatIntel,
} from './threatIntel.ts';
import {
  normalizeGeminiAnalysisOutput,
  parseGeminiJsonResponse,
} from './geminiService.ts';
import {
  isAllowedUploadDescriptor,
  validateUploadedFileBuffer,
} from '../server.ts';

test('isPrivateOrReservedIp blocks loopback, RFC1918, CGNAT, metadata, and IPv6 mapped targets', () => {
  const blocked = [
    '',
    'localhost',
    '0.0.0.0',
    '0.10.20.30',
    '127.0.0.1',
    '127.255.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.10',
    '169.254.169.254',
    '100.64.0.1',
    '100.127.255.254',
    '224.0.0.1',
    '240.0.0.1',
    '::',
    '::1',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    'ff02::1',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:7f00:0001',
    'not-an-ip',
  ];
  for (const ip of blocked) {
    assert.equal(isPrivateOrReservedIp(ip), true, `Expected blocked IP: ${ip}`);
  }

  const allowed = ['8.8.8.8', '1.1.1.1', '172.32.0.1', '172.15.0.1', '2606:4700:4700::1111'];
  for (const ip of allowed) {
    assert.equal(isPrivateOrReservedIp(ip), false, `Expected public IP: ${ip}`);
  }
});

test('isSafePublicHostname blocks internal/metadata hostnames and allows valid domains', () => {
  assert.equal(isSafePublicHostname('localhost'), false);
  assert.equal(isSafePublicHostname('metadata.google.internal'), false);
  assert.equal(isSafePublicHostname('printer.local'), false);
  assert.equal(isSafePublicHostname('127.0.0.1'), false);
  assert.equal(isSafePublicHostname('169.254.169.254'), false);
  assert.equal(isSafePublicHostname('example.com'), true);
  assert.equal(isSafePublicHostname('onlinesbi.sbi'), true);
});

test('DNS and TLS inspectors refuse internal and IP-literal targets without outbound calls', async () => {
  const dnsRes = await inspectDomainDns('localhost');
  assert.equal(dnsRes.checked, false);
  assert.equal(dnsRes.aRecords.length, 0);

  const tlsLocal = await inspectTlsCertificate('metadata.google.internal');
  assert.equal(tlsLocal.checked, false);
  assert.equal(tlsLocal.valid, false);

  const tlsReservedIp = await inspectTlsCertificate('example.com', '127.0.0.1');
  assert.equal(tlsReservedIp.checked, false);
  assert.equal(tlsReservedIp.valid, false);
  assert.match(tlsReservedIp.error || '', /reserved ip/i);
});

test('threat intelligence rejects private/non-HTTP URLs and respects user consent', async () => {
  assert.equal(isPublicIntelTargetUrl('http://127.0.0.1/admin'), false);
  assert.equal(isPublicIntelTargetUrl('http://localhost:3000/test'), false);
  assert.equal(isPublicIntelTargetUrl('file:///etc/passwd'), false);
  assert.equal(isPublicIntelTargetUrl('https://suspicious-site.xyz/login'), true);

  const noConsent = await queryExternalThreatIntel(['https://example.com'], false);
  assert.equal(noConsent.length, 4);
  for (const item of noConsent) {
    assert.ok(item.status === 'unconfigured' || item.status === 'skipped_consent');
  }

  const privateTarget = await queryExternalThreatIntel(['http://169.254.169.254/latest'], true);
  assert.equal(privateTarget.length, 4);
  assert.ok(privateTarget.every((p) => p.detail.includes('private, local')));
});

test('Gemini JSON parser strips markdown code fences and rejects malformed payloads', () => {
  const fenced = '```json\n{"verdict":"likely_scam","risk_score":88}\n```';
  const parsed = parseGeminiJsonResponse(fenced);
  assert.equal(parsed.verdict, 'likely_scam');
  assert.equal(parsed.risk_score, 88);

  assert.throws(() => parseGeminiJsonResponse(''), /empty analysis response/i);
  assert.throws(() => parseGeminiJsonResponse('not json at all'), /unreadable response/i);
  assert.throws(() => parseGeminiJsonResponse('[1,2,3]'), /unreadable response/i);
});

test('Gemini schema normalizer clamps scores and enforces safe enum fallbacks', () => {
  const normalized = normalizeGeminiAnalysisOutput({
    verdict: 'fabricated_verdict' as never,
    risk_score: 145,
    risk_level: 'super_danger' as never,
    confidence: 'ultra' as never,
    summary: '  Suspicious link  ',
    red_flags: [
      {
        title: 'Urgency',
        evidence: 'Click in 5 mins',
        explanation: 'Artificial timer',
        severity: 'extreme' as never,
      },
    ],
  });

  assert.equal(normalized.verdict, 'insufficient_evidence');
  assert.equal(normalized.risk_score, 100);
  assert.equal(normalized.risk_level, 'unknown');
  assert.equal(normalized.confidence, 'medium');
  assert.equal(normalized.summary, 'Suspicious link');
  assert.equal(normalized.red_flags[0]?.severity, 'medium');
  assert.equal(normalized.red_flags[0]?.source, 'ai_inference');
});

test('upload validation checks extension/MIME pairing and binary magic-byte signatures', () => {
  assert.equal(isAllowedUploadDescriptor('proof.png', 'image/png'), true);
  assert.equal(isAllowedUploadDescriptor('proof.png', 'application/x-msdownload'), false);
  assert.equal(isAllowedUploadDescriptor('malware.exe', 'image/png'), false);

  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  assert.equal(validateUploadedFileBuffer(validPng, 'shot.png', 'image/png').valid, true);

  const fakePng = Buffer.from('not really a png file');
  assert.equal(validateUploadedFileBuffer(fakePng, 'shot.png', 'image/png').valid, false);

  const validPdf = Buffer.from('%PDF-1.7\n1 0 obj');
  assert.equal(validateUploadedFileBuffer(validPdf, 'doc.pdf', 'application/pdf').valid, true);

  const binaryEml = Buffer.from([0x46, 0x72, 0x6f, 0x6d, 0x00, 0x01]);
  assert.equal(validateUploadedFileBuffer(binaryEml, 'mail.eml', 'message/rfc822').valid, false);
});
