import type {
  ExternalIntelligenceResult,
  ProviderHealthStatus,
  ScanCategory,
  ScanReport,
  WebsiteTechnicalInfo,
} from '../types/trustlens';
import type { DnsInspectionResult } from '../../server/dnsInspector';

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiRequestError(
      data?.error || `Request failed with HTTP ${res.status}`,
      res.status,
      data?.code
    );
  }
  return data as T;
}

export async function fetchProviderHealth(): Promise<ProviderHealthStatus> {
  const res = await fetch('/api/health');
  return parseResponse<ProviderHealthStatus>(res);
}

export async function runUniversalAnalysis(params: {
  category: ScanCategory;
  content: string;
  allowExternalIntel: boolean;
  file?: File | null;
}): Promise<ScanReport> {
  if (params.file) {
    const form = new FormData();
    form.append('category', params.category);
    form.append('content', params.content);
    form.append('allowExternalIntel', String(params.allowExternalIntel));
    form.append('file', params.file);
    const res = await fetch('/api/analyze', {
      method: 'POST',
      body: form,
    });
    return parseResponse<ScanReport>(res);
  }

  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: params.category,
      content: params.content,
      allowExternalIntel: params.allowExternalIntel,
    }),
  });
  return parseResponse<ScanReport>(res);
}

export async function inspectWebsite(params: {
  url: string;
  allowExternalIntel: boolean;
}): Promise<ScanReport> {
  const res = await fetch('/api/website/inspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseResponse<ScanReport>(res);
}

export async function analyzeEmail(params: {
  content: string;
  allowExternalIntel: boolean;
  file?: File | null;
}): Promise<ScanReport> {
  if (params.file) {
    const form = new FormData();
    form.append('content', params.content);
    form.append('allowExternalIntel', String(params.allowExternalIntel));
    form.append('file', params.file);
    const res = await fetch('/api/email/analyze', {
      method: 'POST',
      body: form,
    });
    return parseResponse<ScanReport>(res);
  }
  const res = await fetch('/api/email/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: params.content,
      allowExternalIntel: params.allowExternalIntel,
    }),
  });
  return parseResponse<ScanReport>(res);
}

export async function checkIdentity(params: {
  identityType: 'phone' | 'upi' | 'email' | 'social';
  identifier: string;
  contextNotes: string;
}): Promise<ScanReport> {
  const res = await fetch('/api/identity/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseResponse<ScanReport>(res);
}

export async function sendCopilotMessage(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  language: 'en' | 'ta' | 'hi';
  file?: File | null;
}): Promise<{ reply: string; modelUsed: string }> {
  if (params.file) {
    const form = new FormData();
    form.append('messages', JSON.stringify(params.messages));
    form.append('language', params.language);
    form.append('file', params.file);
    const res = await fetch('/api/copilot', {
      method: 'POST',
      body: form,
    });
    return parseResponse<{ reply: string; modelUsed: string }>(res);
  }
  const res = await fetch('/api/copilot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: params.messages,
      language: params.language,
    }),
  });
  return parseResponse<{ reply: string; modelUsed: string }>(res);
}

export async function lookupThreatIntel(params: {
  indicator: string;
  allowExternalIntel: boolean;
}): Promise<{
  indicator: string;
  lexical: WebsiteTechnicalInfo | null;
  dns?: DnsInspectionResult;
  providers: ExternalIntelligenceResult[];
}> {
  const res = await fetch('/api/intel/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseResponse(res);
}
