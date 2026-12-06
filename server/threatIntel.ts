import type { ExternalIntelligenceResult, ProviderHealthStatus } from '../src/types/trustlens';
import { isSafePublicHostname } from './dnsInspector.ts';

const INTEL_FETCH_TIMEOUT_MS = 8000;

export function isPublicIntelTargetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return isSafePublicHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function getProviderHealth(): ProviderHealthStatus {
  return {
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
    geminiModel: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
    providers: {
      googleWebRisk: Boolean(process.env.GOOGLE_WEB_RISK_API_KEY),
      urlscan: Boolean(process.env.URLSCAN_API_KEY),
      phishtank: Boolean(process.env.PHISHTANK_API_KEY),
      virustotal: Boolean(process.env.VIRUSTOTAL_API_KEY),
    },
  };
}

async function checkGoogleWebRisk(url: string): Promise<ExternalIntelligenceResult> {
  const key = process.env.GOOGLE_WEB_RISK_API_KEY;
  if (!key) {
    return {
      provider: 'Google Web Risk',
      status: 'unconfigured',
      available: false,
      detail: 'GOOGLE_WEB_RISK_API_KEY is not configured on the server.',
    };
  }
  try {
    const endpoint = new URL('https://webrisk.googleapis.com/v1/uris:search');
    endpoint.searchParams.set('key', key);
    endpoint.searchParams.set('uri', url);
    endpoint.searchParams.append('threatTypes', 'MALWARE');
    endpoint.searchParams.append('threatTypes', 'SOCIAL_ENGINEERING');
    endpoint.searchParams.append('threatTypes', 'UNWANTED_SOFTWARE');

    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(INTEL_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return {
        provider: 'Google Web Risk',
        status: 'error',
        available: true,
        detail: `Provider returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as { threat?: { threatTypes?: string[] } };
    if (data?.threat?.threatTypes?.length) {
      return {
        provider: 'Google Web Risk',
        status: 'matched',
        available: true,
        detail: `Matched threat types: ${data.threat.threatTypes.join(', ')}`,
        checkedAt: new Date().toISOString(),
        findings: data.threat,
      };
    }
    return {
      provider: 'Google Web Risk',
      status: 'clean',
      available: true,
      detail: 'No active matches in Google Web Risk threat lists.',
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      provider: 'Google Web Risk',
      status: 'error',
      available: true,
      detail: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

async function checkUrlScan(url: string): Promise<ExternalIntelligenceResult> {
  const key = process.env.URLSCAN_API_KEY;
  if (!key) {
    return {
      provider: 'URLScan.io',
      status: 'unconfigured',
      available: false,
      detail: 'URLSCAN_API_KEY is not configured on the server.',
    };
  }
  try {
    // Always enforce private visibility by default to protect user privacy
    const res = await fetch('https://urlscan.io/api/v1/scan/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-Key': key,
      },
      body: JSON.stringify({
        url,
        visibility: 'private',
      }),
      signal: AbortSignal.timeout(INTEL_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return {
        provider: 'URLScan.io',
        status: 'error',
        available: true,
        detail: `URLScan submission returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      uuid?: string;
      result?: string;
      message?: string;
    };
    return {
      provider: 'URLScan.io',
      status: 'queued',
      available: true,
      detail:
        data.message ||
        'Submitted as private scan to URLScan.io. Results take 10–30 seconds to render.',
      referenceUrl: data.result,
      checkedAt: new Date().toISOString(),
      findings: { uuid: data.uuid, visibility: 'private' },
    };
  } catch (err) {
    return {
      provider: 'URLScan.io',
      status: 'error',
      available: true,
      detail: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

async function checkPhishTank(url: string): Promise<ExternalIntelligenceResult> {
  const key = process.env.PHISHTANK_API_KEY;
  if (!key) {
    return {
      provider: 'PhishTank',
      status: 'unconfigured',
      available: false,
      detail: 'PHISHTANK_API_KEY is not configured on the server.',
    };
  }
  try {
    const body = new URLSearchParams({
      url,
      format: 'json',
      app_key: key,
    });
    const res = await fetch('https://checkurl.phishtank.com/checkurl/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'trustlens-ai/1.0',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(INTEL_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return {
        provider: 'PhishTank',
        status: 'error',
        available: true,
        detail: `PhishTank returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      results?: { in_database?: boolean; valid?: boolean; phish_detail_page?: string };
    };
    if (data?.results?.in_database && data?.results?.valid) {
      return {
        provider: 'PhishTank',
        status: 'matched',
        available: true,
        detail: 'Verified active phishing URL in PhishTank database.',
        referenceUrl: data.results.phish_detail_page,
        checkedAt: new Date().toISOString(),
      };
    }
    return {
      provider: 'PhishTank',
      status: 'clean',
      available: true,
      detail: 'Not listed as a verified phish in PhishTank.',
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      provider: 'PhishTank',
      status: 'error',
      available: true,
      detail: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

async function checkVirusTotal(url: string): Promise<ExternalIntelligenceResult> {
  const key = process.env.VIRUSTOTAL_API_KEY;
  if (!key) {
    return {
      provider: 'VirusTotal',
      status: 'unconfigured',
      available: false,
      detail: 'VIRUSTOTAL_API_KEY is not configured on the server.',
    };
  }
  try {
    const urlId = Buffer.from(url)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: {
        'x-apikey': key,
      },
      signal: AbortSignal.timeout(INTEL_FETCH_TIMEOUT_MS),
    });
    if (res.status === 404) {
      return {
        provider: 'VirusTotal',
        status: 'clean',
        available: true,
        detail: 'URL has no prior analysis record in VirusTotal.',
        checkedAt: new Date().toISOString(),
      };
    }
    if (!res.ok) {
      return {
        provider: 'VirusTotal',
        status: 'error',
        available: true,
        detail: `VirusTotal returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: {
            malicious?: number;
            suspicious?: number;
            harmless?: number;
            undetected?: number;
          };
        };
      };
    };
    const stats = data?.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;
    if (malicious > 0 || suspicious > 0) {
      return {
        provider: 'VirusTotal',
        status: 'matched',
        available: true,
        detail: `Flagged by ${malicious} malicious and ${suspicious} suspicious security vendors.`,
        referenceUrl: `https://www.virustotal.com/gui/url/${urlId}`,
        checkedAt: new Date().toISOString(),
        findings: stats,
      };
    }
    return {
      provider: 'VirusTotal',
      status: 'clean',
      available: true,
      detail: `0 malicious detections across ${stats?.harmless ?? 0} vendor checks.`,
      referenceUrl: `https://www.virustotal.com/gui/url/${urlId}`,
      checkedAt: new Date().toISOString(),
      findings: stats,
    };
  } catch (err) {
    return {
      provider: 'VirusTotal',
      status: 'error',
      available: true,
      detail: err instanceof Error ? err.message : 'Request failed',
    };
  }
}

export async function queryExternalThreatIntel(
  urls: string[],
  userConsented: boolean
): Promise<ExternalIntelligenceResult[]> {
  const health = getProviderHealth();
  if (!urls || urls.length === 0) {
    return [
      {
        provider: 'Google Web Risk',
        status: health.providers.googleWebRisk ? 'clean' : 'unconfigured',
        available: health.providers.googleWebRisk,
        detail: health.providers.googleWebRisk
          ? 'No URLs found in submission to query.'
          : 'GOOGLE_WEB_RISK_API_KEY is not configured.',
      },
      {
        provider: 'URLScan.io',
        status: health.providers.urlscan ? 'clean' : 'unconfigured',
        available: health.providers.urlscan,
        detail: health.providers.urlscan
          ? 'No URLs found in submission to scan.'
          : 'URLSCAN_API_KEY is not configured.',
      },
      {
        provider: 'PhishTank',
        status: health.providers.phishtank ? 'clean' : 'unconfigured',
        available: health.providers.phishtank,
        detail: health.providers.phishtank
          ? 'No URLs found in submission to check.'
          : 'PHISHTANK_API_KEY is not configured.',
      },
      {
        provider: 'VirusTotal',
        status: health.providers.virustotal ? 'clean' : 'unconfigured',
        available: health.providers.virustotal,
        detail: health.providers.virustotal
          ? 'No URLs found in submission to check.'
          : 'VIRUSTOTAL_API_KEY is not configured.',
      },
    ];
  }

  const targetUrl = urls[0].startsWith('http') ? urls[0] : `https://${urls[0]}`;
  if (!isPublicIntelTargetUrl(targetUrl)) {
    return [
      {
        provider: 'Google Web Risk',
        status: health.providers.googleWebRisk ? 'error' : 'unconfigured',
        available: health.providers.googleWebRisk,
        detail: 'Skipped external lookup for private, local, or non-HTTP(S) URL.',
      },
      {
        provider: 'URLScan.io',
        status: health.providers.urlscan ? 'error' : 'unconfigured',
        available: health.providers.urlscan,
        detail: 'Skipped external lookup for private, local, or non-HTTP(S) URL.',
      },
      {
        provider: 'PhishTank',
        status: health.providers.phishtank ? 'error' : 'unconfigured',
        available: health.providers.phishtank,
        detail: 'Skipped external lookup for private, local, or non-HTTP(S) URL.',
      },
      {
        provider: 'VirusTotal',
        status: health.providers.virustotal ? 'error' : 'unconfigured',
        available: health.providers.virustotal,
        detail: 'Skipped external lookup for private, local, or non-HTTP(S) URL.',
      },
    ];
  }

  if (!userConsented) {
    return [
      {
        provider: 'Google Web Risk',
        status: health.providers.googleWebRisk ? 'skipped_consent' : 'unconfigured',
        available: health.providers.googleWebRisk,
        detail: health.providers.googleWebRisk
          ? 'Skipped because external provider sharing consent was not enabled.'
          : 'GOOGLE_WEB_RISK_API_KEY is not configured.',
      },
      {
        provider: 'URLScan.io',
        status: health.providers.urlscan ? 'skipped_consent' : 'unconfigured',
        available: health.providers.urlscan,
        detail: health.providers.urlscan
          ? 'Skipped because external provider sharing consent was not enabled.'
          : 'URLSCAN_API_KEY is not configured.',
      },
      {
        provider: 'PhishTank',
        status: health.providers.phishtank ? 'skipped_consent' : 'unconfigured',
        available: health.providers.phishtank,
        detail: health.providers.phishtank
          ? 'Skipped because external provider sharing consent was not enabled.'
          : 'PHISHTANK_API_KEY is not configured.',
      },
      {
        provider: 'VirusTotal',
        status: health.providers.virustotal ? 'skipped_consent' : 'unconfigured',
        available: health.providers.virustotal,
        detail: health.providers.virustotal
          ? 'Skipped because external provider sharing consent was not enabled.'
          : 'VIRUSTOTAL_API_KEY is not configured.',
      },
    ];
  }

  return Promise.all([
    checkGoogleWebRisk(targetUrl),
    checkUrlScan(targetUrl),
    checkPhishTank(targetUrl),
    checkVirusTotal(targetUrl),
  ]);
}
