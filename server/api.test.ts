import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp, type AppDependencies } from '../server.ts';
import type { GeminiAnalysisOutput } from './geminiService.ts';

function buildMockAiOutput(
  overrides: Partial<GeminiAnalysisOutput> = {}
): GeminiAnalysisOutput {
  return {
    verdict: 'likely_scam',
    risk_score: 84,
    risk_level: 'critical',
    confidence: 'high',
    summary: 'Detected bank impersonation phishing indicators.',
    scam_category: 'Banking KYC Phishing',
    attacker_objective: 'Harvest banking credentials and OTPs',
    red_flags: [
      {
        title: 'AI Detected Brand Spoofing',
        evidence: 'hdfc-kyc-verify.xyz',
        explanation: 'Uses unofficial domain with urgent account suspension pretext.',
        severity: 'critical',
        source: 'ai_inference',
      },
    ],
    indicators: {
      urls: ['https://hdfc-kyc-verify.xyz/login'],
      domains: ['hdfc-kyc-verify.xyz'],
      emails: [],
      phone_numbers: [],
      upi_ids: [],
      keywords: ['kyc'],
    },
    recommended_actions: ['Verify via official banking app'],
    things_to_avoid: ['Do not click the link or share OTPs'],
    verification_steps: ['Call official customer care on the back of your card'],
    limitations: ['Mocked AI response for integration verification'],
    social_engineering: [
      {
        technique: 'Urgency & Fear',
        description: 'Claims account block within 2 hours.',
        evidence: 'will be blocked in 2 hours',
      },
    ],
    ...overrides,
  };
}

async function withTestServer(
  customDeps: Partial<AppDependencies> = {},
  fn: (baseUrl: string) => Promise<void>
) {
  const defaultMocks: Partial<AppDependencies> = {
    getProviderHealth: () => ({
      geminiConfigured: true,
      geminiModel: 'gemini-test-model',
      providers: {
        googleWebRisk: false,
        urlscan: false,
        phishtank: false,
        virustotal: false,
      },
    }),
    inspectDomainDns: async () => ({
      checked: true,
      aRecords: ['93.184.216.34'],
      mxRecords: ['mail.example.com (pri 10)'],
      txtRecords: ['v=spf1 -all'],
      spfPresent: true,
      dmarcPresent: true,
    }),
    inspectTlsCertificate: async () => ({
      checked: true,
      valid: true,
      issuer: 'Let\'s Encrypt',
      subject: 'example.com',
      protocol: 'TLSv1.3',
    }),
    queryExternalThreatIntel: async () => [
      {
        provider: 'Google Web Risk',
        status: 'unconfigured',
        available: false,
        detail: 'Not configured in test harness.',
      },
    ],
    analyzeSubmissionWithGemini: async () => ({
      result: buildMockAiOutput(),
      modelUsed: 'gemini-test-model',
    }),
    chatWithCopilot: async ({ language }) => ({
      reply: `Test copilot reply (${language}). Never share your OTP.`,
      modelUsed: 'gemini-test-model',
    }),
  };

  const app = createApp({ ...defaultMocks, ...customDeps });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('GET /api/health returns service diagnostics and security headers', async () => {
  await withTestServer({}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);

    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'trustlens-ai');
    assert.equal(body.geminiConfigured, true);
    assert.equal(typeof body.uptimeSeconds, 'number');
  });
});

test('POST /api/analyze validates empty submissions and merges deterministic + AI findings', async () => {
  await withTestServer({}, async (baseUrl) => {
    const emptyRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'sms', content: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'sms',
        content: 'Your HDFC Bank KYC is blocked! Verify at https://hdfc-kyc-verify.xyz/login',
        allowExternalIntel: false,
      }),
    });
    assert.equal(okRes.status, 200);
    const report = (await okRes.json()) as Record<string, unknown>;
    assert.equal(report.verdict, 'likely_scam');
    assert.ok(Number(report.risk_score) >= 80);
    assert.equal(report.modelUsed, 'gemini-test-model');
    assert.ok(Array.isArray(report.red_flags) && report.red_flags.length >= 2);
  });
});

test('POST /api/analyze enforces upload signature and MIME checks', async () => {
  await withTestServer({}, async (baseUrl) => {
    const badMimeForm = new FormData();
    badMimeForm.append('category', 'screenshot');
    badMimeForm.append(
      'file',
      new Blob(['MZ-fake-exe'], { type: 'application/x-msdownload' }),
      'payload.exe'
    );
    const badMimeRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      body: badMimeForm,
    });
    assert.equal(badMimeRes.status, 400);

    const spoofedPngForm = new FormData();
    spoofedPngForm.append('category', 'screenshot');
    spoofedPngForm.append(
      'file',
      new Blob(['definitely not a png'], { type: 'image/png' }),
      'fake.png'
    );
    const spoofedRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      body: spoofedPngForm,
    });
    assert.equal(spoofedRes.status, 400);

    const validPngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const validForm = new FormData();
    validForm.append('category', 'screenshot');
    validForm.append('file', new Blob([validPngBytes], { type: 'image/png' }), 'valid.png');
    const okRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      body: validForm,
    });
    assert.equal(okRes.status, 200);
  });
});

test('POST /api/website/inspect inspects URL DNS/TLS and validates malformed URLs', async () => {
  await withTestServer({}, async (baseUrl) => {
    const invalidRes = await fetch(`${baseUrl}/api/website/inspect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://[::1' }),
    });
    assert.equal(invalidRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/website/inspect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://hdfc-kyc-verify.xyz/login',
        allowExternalIntel: false,
      }),
    });
    assert.equal(okRes.status, 200);
    const report = (await okRes.json()) as { website_info?: Array<{ hostname: string; dns?: { checked: boolean } }> };
    assert.equal(report.website_info?.[0]?.hostname, 'hdfc-kyc-verify.xyz');
    assert.equal(report.website_info?.[0]?.dns?.checked, true);
  });
});

test('POST /api/email/analyze computes email header authentication mismatches and score boosts', async () => {
  await withTestServer(
    {
      analyzeSubmissionWithGemini: async () => ({
        result: buildMockAiOutput({ risk_score: 40, verdict: 'suspicious', risk_level: 'medium' }),
        modelUsed: 'gemini-test-model',
      }),
    },
    async (baseUrl) => {
      const rawEmail = [
        'From: "HDFC Alert" <support@mail-verify.xyz>',
        'Reply-To: collect@gmail.com',
        'Authentication-Results: mx.example.com; spf=fail; dkim=none; dmarc=fail',
        'Subject: Account Block Notice',
        '',
        'Update KYC now.',
      ].join('\n');

      const res = await fetch(`${baseUrl}/api/email/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: rawEmail, allowExternalIntel: false }),
      });
      assert.equal(res.status, 200);
      const report = (await res.json()) as {
        risk_score: number;
        email_info?: { spf: string; dmarc: string; domainMismatch: boolean };
      };
      assert.equal(report.email_info?.spf, 'fail');
      assert.equal(report.email_info?.dmarc, 'fail');
      assert.equal(report.email_info?.domainMismatch, true);
      assert.ok(report.risk_score >= 70);
    }
  );
});

test('POST /api/identity/check avoids flagging bare phone numbers without context as fraudulent', async () => {
  await withTestServer(
    {
      analyzeSubmissionWithGemini: async () => ({
        result: buildMockAiOutput({
          risk_score: 12,
          verdict: 'insufficient_evidence',
          risk_level: 'low',
          confidence: 'low',
        }),
        modelUsed: 'gemini-test-model',
      }),
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/identity/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identityType: 'phone',
          identifier: '+91 9876543210',
          contextNotes: '',
        }),
      });
      assert.equal(res.status, 200);
      const report = (await res.json()) as { verdict: string; risk_level: string };
      assert.equal(report.verdict, 'insufficient_evidence');
      assert.equal(report.risk_level, 'unknown');
    }
  );
});

test('POST /api/copilot handles malformed JSON gracefully and responds cleanly to valid messages', async () => {
  await withTestServer({}, async (baseUrl) => {
    const form = new FormData();
    form.append('messages', '{not-valid-json');
    const badRes = await fetch(`${baseUrl}/api/copilot`, {
      method: 'POST',
      body: form,
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/copilot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Is asking for UPI PIN to receive money a scam?' }],
        language: 'ta',
      }),
    });
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as { reply: string };
    assert.ok(data.reply.includes('(ta)'));
  });
});

test('POST /api/intel/lookup and rate limiter respond as expected', async () => {
  await withTestServer({ rateLimitMaxPerMinute: 3 }, async (baseUrl) => {
    const r1 = await fetch(`${baseUrl}/api/intel/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ indicator: 'https://bit.ly/demo-link', allowExternalIntel: false }),
    });
    assert.equal(r1.status, 200);

    await fetch(`${baseUrl}/api/health`);
    await fetch(`${baseUrl}/api/health`);
    const r4 = await fetch(`${baseUrl}/api/health`);
    assert.equal(r4.status, 429);
  });
});
