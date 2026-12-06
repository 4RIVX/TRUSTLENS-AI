import React, { useState } from 'react';
import {
  Globe,
  Lock,
  Network,
  Search,
  Server,
  ShieldAlert,
} from 'lucide-react';
import type {
  PrivacySettings,
  ProviderHealthStatus,
  ScanReport,
} from '../types/trustlens';
import { inspectUrlLexically } from '../utils/scamRules';
import { ApiRequestError, inspectWebsite } from '../utils/api';
import {
  GeminiSetupNotice,
  RiskScoreGauge,
  ScanProgressSequence,
  VerdictLabel,
} from './RiskVisuals';

type InspectorTab =
  | 'summary'
  | 'detection'
  | 'details'
  | 'infrastructure'
  | 'network'
  | 'history';

export function WebsiteInspectorPage({
  history,
  privacySettings,
  health,
  onReportGenerated,
  onOpenReport,
  onOpenSampleReport,
}: {
  history: ScanReport[];
  privacySettings: PrivacySettings;
  health: ProviderHealthStatus | null;
  onReportGenerated: (report: ScanReport, snippet: string) => void;
  onOpenReport: (report: ScanReport) => void;
  onOpenSampleReport: () => void;
}) {
  const [urlInput, setUrlInput] = useState('');
  const [allowExternalIntel, setAllowExternalIntel] = useState(
    privacySettings.defaultExternalIntelConsent
  );
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [activeTab, setActiveTab] = useState<InspectorTab>('summary');
  const [currentReport, setCurrentReport] = useState<ScanReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);

  const previewLexical = urlInput.trim() ? inspectUrlLexically(urlInput) : null;
  const siteInfo = currentReport?.website_info?.[0] ?? previewLexical;
  const websiteHistory = history.filter((r) => r.submissionType === 'url');

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Enter a website URL to inspect.');
      return;
    }
    setErrorMsg(null);
    setGeminiMissing(false);
    setLoading(true);
    setStage(0);

    const timer = window.setInterval(() => {
      setStage((s) => (s < 5 ? s + 1 : s));
    }, 600);

    try {
      const report = await inspectWebsite({
        url: urlInput.trim(),
        allowExternalIntel,
      });
      window.clearInterval(timer);
      setCurrentReport(report);
      onReportGenerated(report, urlInput.trim());
      setActiveTab('summary');
    } catch (err) {
      window.clearInterval(timer);
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Website inspection failed.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[var(--tl-text)]">
              Website Inspector
            </h1>
            <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
              Isolated URL lexical forensics, DNS &amp; TLS certificate checks, and brand impersonation analysis.
            </p>
          </div>
          <span className="text-[11px] font-mono text-[var(--tl-warning)]">
            Isolated Mode · Never navigates your browser
          </span>
        </div>

        <form onSubmit={handleInspect} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Enter URL to investigate (e.g. https://hdfc-kyc-verify.xyz/login)"
              aria-label="Website URL to inspect"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[13px] font-mono text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{loading ? 'Inspecting...' : 'Inspect Website'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--tl-text-muted)] mr-1">Examples:</span>
            {[
              'https://hdfc-kyc-update.xyz/login?otp=1',
              'https://bit.ly/3x-reward-claim',
              'https://www.rbi.org.in/',
            ].map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setUrlInput(ex)}
                className="px-2 py-1 rounded border border-[var(--tl-border)] bg-[var(--tl-bg)] font-mono text-[11px] text-[var(--tl-text-secondary)] hover:border-[var(--tl-accent)] hover:text-[var(--tl-text)]"
              >
                {ex}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--tl-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={allowExternalIntel}
              onChange={(e) => setAllowExternalIntel(e.target.checked)}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
            <span>Query external threat-intel providers</span>
          </label>
        </div>

        <div className="text-[11px] text-[var(--tl-text-muted)]">
          Note: HTTPS encryption alone never proves a domain is genuine—phishing pages frequently carry valid TLS certificates.
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3.5 text-xs text-[var(--tl-critical)]">
          {errorMsg}
        </div>
      )}

      {geminiMissing && (
        <GeminiSetupNotice
          message="Live AI URL assessment requires GEMINI_API_KEY. Live lexical URL parsing is shown below."
          onViewSample={onOpenSampleReport}
        />
      )}

      {loading && (
        <ScanProgressSequence
          activeStage={stage}
          externalProvidersEnabled={
            allowExternalIntel &&
            Boolean(
              health?.providers.googleWebRisk ||
                health?.providers.urlscan ||
                health?.providers.phishtank ||
                health?.providers.virustotal
            )
          }
        />
      )}

      {(currentReport || siteInfo) && !loading && (
        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] overflow-hidden">
          <div className="px-4 pt-2 border-b border-[var(--tl-border)] flex items-center gap-1 overflow-x-auto bg-[var(--tl-bg)]/40">
            {(
              [
                { id: 'summary', label: 'Summary' },
                { id: 'detection', label: 'Detection' },
                { id: 'details', label: 'Website Details' },
                { id: 'infrastructure', label: 'Infrastructure' },
                { id: 'network', label: 'Network Activity' },
                { id: 'history', label: `History (${websiteHistory.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'border-[var(--tl-accent)] text-[var(--tl-text)]'
                    : 'border-transparent text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {activeTab === 'summary' && (
              <div className="grid md:grid-cols-12 gap-6 items-center">
                {currentReport ? (
                  <>
                    <div className="md:col-span-4 flex justify-center">
                      <RiskScoreGauge
                        score={currentReport.risk_score}
                        riskLevel={currentReport.risk_level}
                      />
                    </div>
                    <div className="md:col-span-8 space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <VerdictLabel
                          verdict={currentReport.verdict}
                          riskLevel={currentReport.risk_level}
                        />
                        <span className="text-xs font-mono text-[var(--tl-text-muted)]">
                          {siteInfo?.hostname}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold text-[var(--tl-text)]">
                        {currentReport.scam_category}
                      </h2>
                      <p className="text-[13px] text-[var(--tl-text-secondary)] leading-relaxed">
                        {currentReport.summary}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenReport(currentReport)}
                        className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
                      >
                        Open Full Printable Investigation Report
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-12 text-xs text-[var(--tl-text-secondary)] space-y-1.5">
                    <div className="font-semibold text-sm text-[var(--tl-text)] font-mono">
                      Lexical Preview: {siteInfo?.hostname}
                    </div>
                    <p>
                      Click &ldquo;Inspect Website&rdquo; to execute server-side DNS/TLS inspection, optional provider lookups, and Gemini AI impersonation evaluation.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'detection' && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--tl-text)]">
                  Threat Intelligence &amp; Red Flags
                </h3>
                {currentReport?.external_intelligence.map((ext, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs"
                  >
                    <div>
                      <div className="font-medium text-[var(--tl-text)]">
                        {ext.provider}
                      </div>
                      <div className="text-[var(--tl-text-muted)] mt-0.5">
                        {ext.detail}
                      </div>
                    </div>
                    <span className="font-mono uppercase text-[11px] text-[var(--tl-text-muted)]">
                      {ext.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
                {currentReport?.red_flags.map((rf, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--tl-text)]">
                        {rf.title}
                      </span>
                      <span className="font-mono uppercase text-[var(--tl-warning)]">
                        {rf.severity}
                      </span>
                    </div>
                    <p className="text-[var(--tl-text-secondary)]">
                      {rf.explanation}
                    </p>
                  </div>
                ))}
                {!currentReport && (
                  <p className="text-xs text-[var(--tl-text-muted)]">
                    Run an inspection to populate provider detections and red flags.
                  </p>
                )}
              </div>
            )}

            {activeTab === 'details' && siteInfo && (
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] space-y-2">
                  <div className="font-medium text-[var(--tl-text)]">
                    URL Anatomy
                  </div>
                  <div className="font-mono text-[11px] space-y-1 text-[var(--tl-text-secondary)] break-all">
                    <div>Normalized: {siteInfo.normalizedUrl}</div>
                    <div>Hostname: {siteInfo.hostname}</div>
                    <div>Root Domain: {siteInfo.rootDomain}</div>
                    <div>Subdomain: {siteInfo.subdomain || '—'}</div>
                    <div>Path: {siteInfo.path}</div>
                    <div>
                      Protocol / Port: {siteInfo.protocol.toUpperCase()} /{' '}
                      {siteInfo.port}
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] space-y-2">
                  <div className="font-medium text-[var(--tl-text)]">
                    Lexical Risk Signals
                  </div>
                  <ul className="space-y-1.5 text-[var(--tl-text-secondary)]">
                    <li>
                      Brand Lookalike: {siteInfo.lookalikeTarget || 'None matched'}
                    </li>
                    <li>
                      Direct IP Host: {siteInfo.isIpAddress ? 'Yes (High Risk)' : 'No'}
                    </li>
                    <li>
                      Punycode (xn--): {siteInfo.isPunycode ? 'Yes (Homograph Risk)' : 'No'}
                    </li>
                    <li>
                      URL Shortener:{' '}
                      {siteInfo.isUrlShortener ? 'Yes (Destination Obscured)' : 'No'}
                    </li>
                    <li>High-Abuse TLD: {siteInfo.suspiciousTld ? 'Yes' : 'No'}</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'infrastructure' && (
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] space-y-2">
                  <div className="flex items-center gap-2 font-medium text-[var(--tl-text)]">
                    <Server className="w-3.5 h-3.5 text-[var(--tl-accent)]" />
                    <span>DNS Records</span>
                  </div>
                  {siteInfo?.dns?.checked ? (
                    <div className="font-mono text-[11px] space-y-1.5 text-[var(--tl-text-secondary)]">
                      <div>
                        A Records: {siteInfo.dns.aRecords.join(', ') || 'None resolved'}
                      </div>
                      <div>
                        MX Records: {siteInfo.dns.mxRecords.join(', ') || 'None'}
                      </div>
                      <div>
                        SPF: {siteInfo.dns.spfPresent ? 'Present' : 'Not detected'}
                      </div>
                      <div>
                        DMARC: {siteInfo.dns.dmarcPresent ? 'Present' : 'Not detected'}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[var(--tl-text-muted)]">
                      {siteInfo?.dns?.error ||
                        'Run inspection to query public DNS records.'}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] space-y-2">
                  <div className="flex items-center gap-2 font-medium text-[var(--tl-text)]">
                    <Lock className="w-3.5 h-3.5 text-[var(--tl-success)]" />
                    <span>SSL / TLS Certificate</span>
                  </div>
                  {siteInfo?.tls?.checked ? (
                    <div className="font-mono text-[11px] space-y-1.5 text-[var(--tl-text-secondary)]">
                      <div>Chain Valid: {siteInfo.tls.valid ? 'Yes' : 'No'}</div>
                      <div>Issuer: {siteInfo.tls.issuer || 'Unknown'}</div>
                      <div>Subject: {siteInfo.tls.subject || 'Unknown'}</div>
                      <div>Protocol: {siteInfo.tls.protocol || 'Unknown'}</div>
                      <div>Expires: {siteInfo.tls.validTo || 'Unknown'}</div>
                    </div>
                  ) : (
                    <p className="text-[var(--tl-text-muted)]">
                      {siteInfo?.tls?.error ||
                        'Run inspection to inspect TLS handshake.'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'network' && (
              <div className="space-y-3 text-xs text-[var(--tl-text-secondary)]">
                <div className="flex items-center gap-2 font-medium text-[var(--tl-text)]">
                  <Network className="w-3.5 h-3.5 text-[var(--tl-accent)]" />
                  <span>Query Parameters &amp; Isolation Boundary</span>
                </div>
                {siteInfo?.queryParams.length ? (
                  <div className="font-mono text-[11px] bg-[var(--tl-bg)] border border-[var(--tl-border)] p-3 rounded-md space-y-1">
                    {siteInfo.queryParams.map((q, idx) => (
                      <div key={idx}>
                        {q.key} = {q.value}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No URL query parameters present.</p>
                )}
                <div className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[var(--tl-warning)] shrink-0 mt-0.5" />
                  <p>
                    Remote DOM snapshots and live HTTP redirects are only displayed when URLScan.io or an isolated sandbox provider is configured and consented.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2 text-xs">
                {websiteHistory.length === 0 ? (
                  <p className="text-[var(--tl-text-muted)]">
                    No prior website scans in local archive.
                  </p>
                ) : (
                  websiteHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]"
                    >
                      <div>
                        <div className="font-mono font-medium text-[var(--tl-text)]">
                          {item.submissionLabel}
                        </div>
                        <div className="text-[11px] text-[var(--tl-text-muted)]">
                          {new Date(item.createdAt).toLocaleString()} · Risk{' '}
                          {item.risk_score}/100
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReport(item)}
                        className="text-[var(--tl-accent)] font-medium hover:underline"
                      >
                        Open Report
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
