import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  PhoneCall,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { AppRoute, ScanReport } from '../types/trustlens';
import {
  RiskScoreGauge,
  VerdictLabel,
  WorkflowStageHeader,
} from './RiskVisuals';
import {
  exportReportAsJson,
  exportReportAsPdf,
  formatReportSummaryText,
} from '../utils/reportExport';

interface ReportViewPageProps {
  report: ScanReport;
  onStartNewScan: () => void;
  onNavigate: (route: AppRoute) => void;
}

function CollapsibleReportSection({
  title,
  subtitle,
  defaultOpen = true,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 border-b border-[var(--tl-border)] bg-[var(--tl-bg)]/40 hover:bg-[var(--tl-surface)]/40 transition-colors text-left"
      >
        <div>
          <h2 className="text-sm font-medium text-[var(--tl-text)]">{title}</h2>
          {subtitle && (
            <p className="text-[11px] text-[var(--tl-text-muted)] mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[var(--tl-text-muted)] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--tl-text-muted)] shrink-0" />
        )}
      </button>
      {open && <div className="p-5">{children}</div>}
    </section>
  );
}

export function ReportViewPage({
  report,
  onStartNewScan,
  onNavigate,
}: ReportViewPageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatReportSummaryText(report));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const finalRecommendation =
    report.verdict === 'likely_scam' && report.risk_score >= 80
      ? 'Do not interact with this content. If money or credentials were shared, report the incident immediately.'
      : report.verdict === 'likely_scam'
        ? 'Avoid interacting with this content. Block the sender and do not click links or authorize payments.'
        : report.verdict === 'suspicious'
          ? 'Verify independently through the organisation’s official app or known website before taking any action.'
          : report.verdict === 'insufficient_evidence'
            ? 'Insufficient evidence to confirm safety or fraud. Verify the source independently before proceeding.'
            : 'No concerning indicators were identified in this submission; proceed with standard caution.';

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Scan History</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[var(--tl-success)]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[var(--tl-text-muted)]" />
            )}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportAsJson(report)}
            className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-[var(--tl-text-muted)]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportAsPdf(report)}
            className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[var(--tl-text-muted)]" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={onStartNewScan}
            className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium"
          >
            New Scan
          </button>
        </div>
      </div>

      <WorkflowStageHeader currentStep={3} />

      {report.isSampleReport && (
        <div className="rounded-md border border-[var(--tl-accent)]/30 bg-[var(--tl-accent-soft)] px-4 py-2.5 text-xs text-[var(--tl-text)]">
          <strong>Sample Investigation Report:</strong> Educational demonstration illustrating how TRUSTLENS AI structures forensic findings.
        </div>
      )}

      {/* Restrained Verdict & Metadata Header */}
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 sm:p-6">
        <div className="grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex justify-center border-b md:border-b-0 md:border-r border-[var(--tl-border)] pb-5 md:pb-0 md:pr-6">
            <RiskScoreGauge score={report.risk_score} riskLevel={report.risk_level} />
          </div>

          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <VerdictLabel verdict={report.verdict} riskLevel={report.risk_level} />
                <span className="text-[11px] font-mono text-[var(--tl-text-muted)]">
                  Severity: <strong className="text-[var(--tl-text)] uppercase">{report.risk_level}</strong>
                  {' · '}
                  Confidence: <strong className="text-[var(--tl-text)] capitalize">{report.confidence}</strong>
                </span>
              </div>
              <span className="text-[11px] font-mono text-[var(--tl-text-muted)] tabular-nums">
                {new Date(report.createdAt).toLocaleString()}
              </span>
            </div>

            <div>
              <h1 className="text-lg sm:text-xl font-semibold text-[var(--tl-text)]">
                {report.scam_category}
              </h1>
              <p className="mt-1 text-[11px] font-mono text-[var(--tl-text-muted)]">
                ID: {report.id} · Type: {report.submissionType.replace('_', ' ').toUpperCase()} · Analysis: {report.analysis_type.replace('_', ' ')}
                {report.modelUsed ? ` · Model: ${report.modelUsed}` : ''}
              </p>
            </div>

            <div className="space-y-1">
              <h2 className="text-[11px] font-medium uppercase tracking-wider text-[var(--tl-text-muted)]">
                Executive Summary
              </h2>
              <p className="text-[13px] text-[var(--tl-text-secondary)] leading-relaxed">
                {report.summary}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[var(--tl-border)] text-xs">
              <span className="font-medium text-[var(--tl-text)]">
                Recommended Stance:{' '}
              </span>
              <span className="text-[var(--tl-text-secondary)]">
                {finalRecommendation}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Banner for Medium / High / Critical */}
      {report.risk_score >= 30 && (
        <section className="rounded-lg border border-[var(--tl-critical)]/30 bg-[var(--tl-critical-soft)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-4 h-4 text-[var(--tl-critical)] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-[var(--tl-text)]">
                Already clicked, shared an OTP, or transferred money?
              </div>
              <p className="text-[var(--tl-text-secondary)]">
                In India, call helpline <strong className="font-mono text-[var(--tl-text)]">1930</strong> immediately, report on <strong className="font-mono">cybercrime.gov.in</strong>, or verify entities on RBI Sachet.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="tel:1930"
              className="px-3 py-1.5 rounded-md bg-[var(--tl-critical)] text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call 1930</span>
            </a>
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-md border border-[var(--tl-critical)]/40 text-[var(--tl-critical)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--tl-critical)]/10"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('emergency')}
              className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-[var(--tl-text)] text-xs font-medium"
            >
              Emergency Checklist
            </button>
          </div>
        </section>
      )}

      {/* Why This Is Risky + Detected Threats & Attacker Objective */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8">
          <CollapsibleReportSection
            title="Why This Is Risky"
            subtitle="Evidence-backed red flags and rule matches"
          >
            {report.red_flags.length === 0 ? (
              <p className="text-xs text-[var(--tl-text-muted)]">
                No specific red flags were extracted from this submission.
              </p>
            ) : (
              <div className="space-y-3">
                {report.red_flags.map((rf, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--tl-text)]">
                        {rf.title}
                      </span>
                      <span className="text-[10.5px] font-mono uppercase text-[var(--tl-text-muted)]">
                        {rf.severity} ·{' '}
                        {rf.source === 'local_rule'
                          ? 'Deterministic Rule'
                          : rf.source === 'external_intel'
                            ? 'External Intel'
                            : 'AI Analysis'}
                      </span>
                    </div>
                    {rf.evidence && (
                      <div className="text-[11px] font-mono bg-[var(--tl-bg-secondary)] border border-[var(--tl-border)] px-2.5 py-1.5 rounded text-[var(--tl-text-secondary)] break-all">
                        Evidence: {rf.evidence}
                      </div>
                    )}
                    <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
                      {rf.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleReportSection>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <CollapsibleReportSection title="Attacker's Possible Objective">
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[11px] text-[var(--tl-text-muted)]">
                  Detected Threats / Category
                </div>
                <div className="font-semibold text-[var(--tl-text)] mt-0.5">
                  {report.scam_category}
                </div>
              </div>
              <div className="pt-2.5 border-t border-[var(--tl-border)]">
                <div className="text-[11px] text-[var(--tl-text-muted)]">
                  Likely Motive
                </div>
                <p className="text-[var(--tl-text-secondary)] mt-0.5 leading-relaxed">
                  {report.attacker_objective}
                </p>
              </div>
            </div>
          </CollapsibleReportSection>

          {report.social_engineering && report.social_engineering.length > 0 && (
            <CollapsibleReportSection title="Social Engineering Tactics">
              <div className="space-y-2.5 text-xs">
                {report.social_engineering.map((se, i) => (
                  <div
                    key={i}
                    className="pb-2.5 last:pb-0 border-b last:border-b-0 border-[var(--tl-border)]"
                  >
                    <div className="font-medium text-[var(--tl-warning)]">
                      {se.technique}
                    </div>
                    <p className="text-[var(--tl-text-secondary)] mt-0.5">
                      {se.description}
                    </p>
                  </div>
                ))}
              </div>
            </CollapsibleReportSection>
          )}
        </div>
      </div>

      {/* Extracted Evidence & Technical Intelligence */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <CollapsibleReportSection
            title="Extracted Evidence"
            subtitle="Parsed technical observables"
          >
            <div className="space-y-3 text-xs">
              {[
                { label: 'URLs', items: report.indicators.urls },
                { label: 'Domains', items: report.indicators.domains },
                { label: 'UPI / Payment Handles', items: report.indicators.upi_ids },
                { label: 'Phone Numbers', items: report.indicators.phone_numbers },
                { label: 'Email Addresses', items: report.indicators.emails },
                { label: 'Suspicious Keywords', items: report.indicators.keywords },
              ].map((group) => (
                <div key={group.label}>
                  <div className="text-[var(--tl-text-muted)] font-medium mb-1">
                    {group.label} ({group.items.length})
                  </div>
                  {group.items.length === 0 ? (
                    <div className="text-[var(--tl-text-muted)] opacity-60">
                      None extracted
                    </div>
                  ) : (
                    <div className="font-mono text-[11px] text-[var(--tl-text)] bg-[var(--tl-bg)] border border-[var(--tl-border)] rounded-md p-2.5 space-y-1 break-all">
                      {group.items.map((item, idx) => (
                        <div key={idx}>{item}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CollapsibleReportSection>
        </div>

        <div className="lg:col-span-7">
          <CollapsibleReportSection
            title="Technical Intelligence"
            subtitle="External reputation & infrastructure inspection"
          >
            <div className="space-y-3">
              {report.external_intelligence.length === 0 ? (
                <p className="text-xs text-[var(--tl-text-muted)]">
                  No external threat-intelligence lookups were requested for this scan.
                </p>
              ) : (
                report.external_intelligence.map((ext, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs"
                  >
                    <div>
                      <div className="font-medium text-[var(--tl-text)]">
                        {ext.provider}
                      </div>
                      <div className="text-[var(--tl-text-secondary)] mt-0.5">
                        {ext.detail}
                      </div>
                    </div>
                    <span className="font-mono uppercase text-[10.5px] text-[var(--tl-text-muted)] shrink-0">
                      {ext.status.replace('_', ' ')}
                    </span>
                  </div>
                ))
              )}

              {report.website_info && report.website_info.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-medium text-[var(--tl-text)]">
                    Domain, DNS &amp; TLS Snapshot
                  </div>
                  {report.website_info.map((site, i) => (
                    <div
                      key={i}
                      className="rounded-md border border-[var(--tl-border)] p-3 text-[11px] font-mono space-y-1 bg-[var(--tl-bg)] text-[var(--tl-text-secondary)]"
                    >
                      <div className="text-[var(--tl-text)] font-medium">
                        Host: {site.hostname} · {site.protocol.toUpperCase()}
                      </div>
                      <div>
                        Flags:{' '}
                        {site.lookalikeTarget
                          ? `Lookalike (${site.lookalikeTarget})`
                          : 'No known brand mismatch'}
                        {site.isIpAddress ? ' · Raw IP' : ''}
                        {site.isPunycode ? ' · Punycode' : ''}
                        {site.isUrlShortener ? ' · Shortener' : ''}
                      </div>
                      {site.dns?.checked && (
                        <div>
                          DNS A: {site.dns.aRecords.join(', ') || 'None'} · SPF:{' '}
                          {site.dns.spfPresent ? 'Present' : 'Absent'} · DMARC:{' '}
                          {site.dns.dmarcPresent ? 'Present' : 'Absent'}
                        </div>
                      )}
                      {site.tls?.checked && (
                        <div>
                          TLS: {site.tls.valid ? 'Trusted' : 'Untrusted/Error'} · Issuer:{' '}
                          {site.tls.issuer || 'Unknown'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {report.email_info && (
                <div className="rounded-md border border-[var(--tl-border)] p-3 text-[11px] font-mono space-y-1 bg-[var(--tl-bg)] text-[var(--tl-text-secondary)]">
                  <div className="text-[var(--tl-text)] font-medium">
                    Email Authentication Headers
                  </div>
                  <div>
                    SPF: {report.email_info.spf.toUpperCase()} · DKIM:{' '}
                    {report.email_info.dkim.toUpperCase()} · DMARC:{' '}
                    {report.email_info.dmarc.toUpperCase()}
                  </div>
                  <div>
                    Sender Mismatch:{' '}
                    {report.email_info.domainMismatch ? 'Detected' : 'None observed'}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleReportSection>
        </div>
      </div>

      {/* Recommended Actions, Things to Avoid & Verification Steps */}
      <section className="grid md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-[var(--tl-success)]">
            <CheckCircle2 className="w-4 h-4" />
            <h2 className="text-sm font-medium">Recommended Actions</h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
            {report.recommended_actions.map((act, i) => (
              <li key={i}>• {act}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-[var(--tl-critical)]">
            <XCircle className="w-4 h-4" />
            <h2 className="text-sm font-medium">Things To Avoid</h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
            {report.things_to_avoid.map((avoid, i) => (
              <li key={i}>• {avoid}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-[var(--tl-accent)]">
            <ShieldAlert className="w-4 h-4" />
            <h2 className="text-sm font-medium">Verification Steps</h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
            {report.verification_steps.map((step, i) => (
              <li key={i}>• {step}</li>
            ))}
          </ul>
          {report.limitations.length > 0 && (
            <div className="pt-2.5 border-t border-[var(--tl-border)] text-[11px] text-[var(--tl-text-muted)] space-y-1">
              {report.limitations.map((lim, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <FileText className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>{lim}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
