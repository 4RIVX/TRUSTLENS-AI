import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Radar,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type {
  ExternalIntelligenceResult,
  ProviderHealthStatus,
  WebsiteTechnicalInfo,
} from '../types/trustlens';
import { EDUCATIONAL_THREAT_PATTERNS } from '../data/scamCatalog';
import { lookupThreatIntel } from '../utils/api';

const INTEL_FILTERS = [
  'All',
  'Phishing',
  'Malware',
  'Fraudulent Websites',
  'Impersonation',
  'Financial Scams',
  'Fake Advertisements',
] as const;

export function ThreatIntelPage({
  health,
}: {
  health: ProviderHealthStatus | null;
}) {
  const [filter, setFilter] = useState<(typeof INTEL_FILTERS)[number]>('All');
  const [expandedId, setExpandedId] = useState<string | null>(
    EDUCATIONAL_THREAT_PATTERNS[0]?.id ?? null
  );
  const [indicator, setIndicator] = useState('');
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    indicator: string;
    lexical: WebsiteTechnicalInfo | null;
    providers: ExternalIntelligenceResult[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredPatterns =
    filter === 'All'
      ? EDUCATIONAL_THREAT_PATTERNS
      : EDUCATIONAL_THREAT_PATTERNS.filter((p) => p.category === filter);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!indicator.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await lookupThreatIntel({
        indicator: indicator.trim(),
        allowExternalIntel: consent,
      });
      setLookupResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const providerCards = [
    {
      name: 'Google Web Risk',
      configured: Boolean(health?.providers.googleWebRisk),
      desc: 'Checks URLs against Google Phishing, Malware, and Unwanted Software lists.',
    },
    {
      name: 'URLScan.io (Private)',
      configured: Boolean(health?.providers.urlscan),
      desc: 'Isolated private URL scans without public index exposure.',
    },
    {
      name: 'PhishTank',
      configured: Boolean(health?.providers.phishtank),
      desc: 'Community-verified active phishing URL feed.',
    },
    {
      name: 'VirusTotal',
      configured: Boolean(health?.providers.virustotal),
      desc: 'Multi-engine URL analysis via server-side API adapter.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[var(--tl-text)]">
              Threat Intelligence
            </h1>
            <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
              Query configured intelligence providers or examine documented digital scam campaign patterns.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--tl-text-muted)]">
            Feeds: {providerCards.filter((p) => p.configured).length} / 4 Configured
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {providerCards.map((p) => (
            <div
              key={p.name}
              className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-[var(--tl-text)]">
                  {p.name}
                </span>
                {p.configured ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)] shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-[var(--tl-text-muted)] shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-[var(--tl-text-muted)] leading-snug">
                {p.configured ? 'Configured' : 'Unconfigured'} · {p.desc}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleLookup} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--tl-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={indicator}
                onChange={(e) => setIndicator(e.target.value)}
                placeholder="Query a suspicious URL or domain across configured providers..."
                aria-label="Threat intelligence indicator"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[13px] font-mono text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>{loading ? 'Querying...' : 'Lookup Indicator'}</span>
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--tl-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
            <span>Consent to sharing this indicator with configured external threat-intel providers.</span>
          </label>
        </form>

        {errorMsg && (
          <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3 text-xs text-[var(--tl-critical)]">
            {errorMsg}
          </div>
        )}

        {lookupResult && (
          <div className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-4 space-y-3 text-xs">
            <div className="font-medium text-[var(--tl-text)] font-mono break-all">
              Indicator: {lookupResult.indicator}
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {lookupResult.providers.map((prov, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--tl-text)]">
                      {prov.provider}
                    </span>
                    <span className="font-mono uppercase text-[10.5px] text-[var(--tl-text-muted)]">
                      {prov.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[var(--tl-text-secondary)]">{prov.detail}</p>
                  {prov.referenceUrl && (
                    <a
                      href={prov.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--tl-accent)] hover:underline"
                    >
                      <span>Provider Report</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Expandable Threat Records */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--tl-text)]">
              Documented Threat Catalog
            </h2>
            <p className="text-xs text-[var(--tl-text-muted)]">
              Educational reference patterns · Click any row to expand technical indicators
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {INTEL_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  filter === cat
                    ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                    : 'border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] divide-y divide-[var(--tl-border)] overflow-hidden">
          {filteredPatterns.map((pat) => {
            const expanded = expandedId === pat.id;
            return (
              <div key={pat.id} className="text-xs">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : pat.id)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-4 hover:bg-[var(--tl-surface)]/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono uppercase text-[10.5px] font-semibold w-16 shrink-0 ${
                        pat.severity === 'critical'
                          ? 'text-[var(--tl-critical)]'
                          : pat.severity === 'high'
                            ? 'text-[#D96A2B] dark:text-[#F0945E]'
                            : 'text-[var(--tl-warning)]'
                      }`}
                    >
                      {pat.severity}
                    </span>
                    <span className="font-medium text-[var(--tl-text)] truncate">
                      {pat.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline text-[11px] text-[var(--tl-text-muted)]">
                      {pat.category} · {pat.region}
                    </span>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--tl-text-muted)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--tl-text-muted)]" />
                    )}
                  </div>
                </button>
                {expanded && (
                  <div className="px-4 pb-4 pt-1 bg-[var(--tl-bg)]/60 space-y-2.5 border-t border-[var(--tl-border)]">
                    <p className="text-[var(--tl-text-secondary)] leading-relaxed">
                      {pat.summary}
                    </p>
                    <div className="font-mono text-[11px] text-[var(--tl-text-muted)]">
                      Indicators: {pat.indicators.join(' · ')}
                    </div>
                    <div className="flex items-start gap-2 text-[var(--tl-success)]">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{pat.guidance}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
