import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  FileText,
  Globe,
  Mail,
  MessageSquareWarning,
  Phone,
  QrCode,
  ScanSearch,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AppRoute,
  ScanCategory,
  ScanReport,
} from '../types/trustlens';
import { EDUCATIONAL_THREAT_PATTERNS } from '../data/scamCatalog';
import { detectSensitivePii } from '../utils/piiDetector';
import { TrustLensSymbol } from './TrustLensLogo';
import { VerdictLabel } from './RiskVisuals';

interface OverviewPageProps {
  history: ScanReport[];
  onNavigate: (route: AppRoute) => void;
  onQuickScan: (
    category: ScanCategory,
    content: string,
    file?: File | null
  ) => void;
  onOpenReport: (report: ScanReport) => void;
  onOpenSampleReport: () => void;
}

type MainWidgetTab = 'url' | 'whatsapp' | 'email' | 'screenshot';

export function OverviewPage({
  history,
  onNavigate,
  onQuickScan,
  onOpenReport,
  onOpenSampleReport,
}: OverviewPageProps) {
  const [widgetTab, setWidgetTab] = useState<MainWidgetTab>('url');
  const [quickInput, setQuickInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [trendMode, setTrendMode] = useState<'weekly' | 'monthly'>('weekly');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const piiFindings = useMemo(() => detectSensitivePii(quickInput), [quickInput]);

  const lastScanFormatted = useMemo(() => {
    if (history.length === 0) return 'No scans recorded yet';
    return new Date(history[0].createdAt).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [history]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const dayMs = 86_400_000;
    const recentWindow = history.filter(
      (r) => now - new Date(r.createdAt).getTime() <= 7 * dayMs
    );
    const priorWindow = history.filter((r) => {
      const age = now - new Date(r.createdAt).getTime();
      return age > 7 * dayMs && age <= 14 * dayMs;
    });

    const calcTrend = (
      fn: (item: ScanReport) => boolean
    ): string => {
      if (history.length === 0) return 'No scans yet';
      const cur = recentWindow.filter(fn).length;
      const prev = priorWindow.filter(fn).length;
      if (prev === 0) return `${cur} in last 7d`;
      const diff = cur - prev;
      return `${diff >= 0 ? '+' : ''}${diff} vs prior 7d`;
    };

    const totalScans = history.length;
    const threatsDetected = history.filter(
      (r) => r.verdict === 'likely_scam' || r.verdict === 'suspicious'
    ).length;
    const criticalAlerts = history.filter(
      (r) => r.risk_level === 'high' || r.risk_level === 'critical'
    ).length;
    const suspiciousUrls = history.filter(
      (r) =>
        (r.submissionType === 'url' || r.indicators.urls.length > 0) &&
        r.risk_score >= 30
    ).length;

    return [
      {
        label: 'Total Scans',
        value: totalScans,
        trend: calcTrend(() => true),
        tone: 'text-[var(--tl-text)]',
      },
      {
        label: 'Threats Detected',
        value: threatsDetected,
        trend: calcTrend(
          (r) => r.verdict === 'likely_scam' || r.verdict === 'suspicious'
        ),
        tone: 'text-[var(--tl-warning)]',
      },
      {
        label: 'Critical Alerts',
        value: criticalAlerts,
        trend: calcTrend(
          (r) => r.risk_level === 'high' || r.risk_level === 'critical'
        ),
        tone: 'text-[var(--tl-critical)]',
      },
      {
        label: 'Suspicious URLs',
        value: suspiciousUrls,
        trend: calcTrend(
          (r) =>
            (r.submissionType === 'url' || r.indicators.urls.length > 0) &&
            r.risk_score >= 30
        ),
        tone: 'text-[var(--tl-accent)]',
      },
    ];
  }, [history]);

  const riskDistribution = useMemo(() => {
    const counts = { Low: 0, Suspicious: 0, High: 0, Critical: 0 };
    for (const r of history) {
      if (r.risk_level === 'low') counts.Low += 1;
      else if (r.risk_level === 'medium') counts.Suspicious += 1;
      else if (r.risk_level === 'high') counts.High += 1;
      else if (r.risk_level === 'critical') counts.Critical += 1;
    }
    return [
      { name: 'Low', value: counts.Low, color: '#29C48A' },
      { name: 'Suspicious', value: counts.Suspicious, color: '#E8AD54' },
      { name: 'High', value: counts.High, color: '#E88B54' },
      { name: 'Critical', value: counts.Critical, color: '#E36C75' },
    ];
  }, [history]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of history) {
      const cat = r.scam_category || r.submissionType;
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name: name.length > 18 ? `${name.slice(0, 18)}…` : name,
        count,
      }))
      .slice(0, 6);
  }, [history]);

  const activityTrend = useMemo(() => {
    const buckets = new Map<
      string,
      { label: string; scans: number; threats: number }
    >();
    const daysCount = trendMode === 'weekly' ? 7 : 14;
    const now = new Date();
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      buckets.set(key, { label, scans: 0, threats: 0 });
    }
    for (const r of history) {
      const key = r.createdAt.slice(0, 10);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.scans += 1;
        if (r.risk_score >= 30) bucket.threats += 1;
      }
    }
    return Array.from(buckets.values());
  }, [history, trendMode]);

  const securityInsights = useMemo(() => {
    const recs: string[] = [];
    if (history.some((r) => r.indicators.upi_ids.length > 0 || r.upi_info)) {
      recs.push(
        'UPI handles appeared in your investigations. Never enter a UPI PIN to claim cashback or refunds.'
      );
    }
    if (history.some((r) => r.indicators.urls.length > 0)) {
      recs.push(
        'Lookalike domains were flagged in recent scans. Always verify the root domain before signing in.'
      );
    }
    if (history.some((r) => r.email_info?.domainMismatch)) {
      recs.push(
        'Sender domain mismatches were detected in email headers. Inspect Reply-To and DMARC alignment before replying.'
      );
    }
    if (recs.length === 0) {
      recs.push(
        'Run your first URL, message, email, or QR scan to surface personalized threat insights.',
        'Enable auto-redaction in Settings & Privacy Centre to mask OTPs or card digits before external AI checks.'
      );
    }
    return recs;
  }, [history]);

  const handleFilePicked = (file: File | null) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return;
    setAttachedFile(file);
    setWidgetTab('screenshot');
  };

  const handleWidgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim() && !attachedFile) {
      onNavigate('scanner');
      return;
    }
    let resolvedCategory: ScanCategory = widgetTab;
    if (attachedFile?.type === 'application/pdf') resolvedCategory = 'pdf';
    else if (attachedFile?.name.toLowerCase().endsWith('.eml'))
      resolvedCategory = 'email';
    onQuickScan(resolvedCategory, quickInput.trim(), attachedFile);
  };

  const placeholderForTab: Record<MainWidgetTab, string> = {
    url: 'Paste a suspicious website link (e.g. https://hdfc-kyc-verify.xyz/login)...',
    whatsapp: 'Paste an SMS, WhatsApp message, job offer, or UPI payment request...',
    email: 'Paste suspicious email body text or raw email headers...',
    screenshot: 'Add optional context for your uploaded screenshot, QR image, PDF, or .EML...',
  };

  return (
    <div className="space-y-6">
      {/* Compact Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--tl-border)]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 p-2 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] shrink-0">
            <TrustLensSymbol size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--tl-text)]">
              Security Overview
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--tl-text-secondary)]">
              <span>Your digital security, under control.</span>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--tl-text-muted)]">
                ·
              </span>
              <span className="font-mono text-[11px] text-[var(--tl-text-muted)]">
                Last scan: {lastScanFormatted}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSampleReport}
            className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-xs font-medium text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] transition-colors whitespace-nowrap"
          >
            Sample Report
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            <span>New Scan</span>
          </button>
        </div>
      </section>

      {/* Main Multi-Input Scan Widget */}
      <section
        aria-label="Quick investigation scanner"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) handleFilePicked(dropped);
        }}
        className={`rounded-lg border transition-colors bg-[var(--tl-bg-secondary)] p-4 sm:p-5 ${
          dragActive
            ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)]'
            : 'border-[var(--tl-border)]'
        }`}
      >
        <form onSubmit={handleWidgetSubmit} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
              {(
                [
                  { id: 'url', label: 'Website URL' },
                  { id: 'whatsapp', label: 'Suspicious Message' },
                  { id: 'email', label: 'Email' },
                  { id: 'screenshot', label: 'File / Image / PDF / QR' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWidgetTab(tab.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    widgetTab === tab.id
                      ? 'bg-[var(--tl-surface)] text-[var(--tl-text)] border border-[var(--tl-border)]'
                      : 'text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.eml,.txt"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded-md border border-[var(--tl-border)] hover:bg-[var(--tl-surface)] text-xs font-medium text-[var(--tl-text-secondary)] inline-flex items-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Attach File</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={placeholderForTab[widgetTab]}
              aria-label="Quick scan input"
              className="flex-1 px-3.5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)] transition-colors"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ScanSearch className="w-3.5 h-3.5" />
              <span>Analyse</span>
            </button>
          </div>

          {attachedFile && (
            <div className="flex items-center justify-between px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-3.5 h-3.5 text-[var(--tl-accent)] shrink-0" />
                <span className="truncate font-medium text-[var(--tl-text)]">
                  {attachedFile.name}
                </span>
                <span className="font-mono text-[11px] text-[var(--tl-text-muted)] shrink-0">
                  {(attachedFile.size / 1024).toFixed(1)} KB · Ready
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                aria-label="Remove attached file"
                className="text-[var(--tl-text-muted)] hover:text-[var(--tl-critical)] p-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {piiFindings.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--tl-warning)]/30 bg-[var(--tl-warning-soft)] text-xs text-[var(--tl-text)]">
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--tl-warning)] shrink-0" />
              <span>
                Sensitive PII detected ({piiFindings.map((f) => f.label).join(', ')}). You can redact this on the next step before AI submission.
              </span>
            </div>
          )}
        </form>
      </section>

      {/* 4-Card Stats Grid */}
      <section aria-label="Security metrics derived from local scan history">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {metrics.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 flex flex-col justify-between"
            >
              <div className="text-xs font-medium text-[var(--tl-text-secondary)]">
                {stat.label}
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span
                  className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${stat.tone}`}
                >
                  {stat.value}
                </span>
                <span className="text-[11px] font-mono text-[var(--tl-text-muted)] truncate">
                  {stat.trend}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compact Lab Shortcuts */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Website Inspector', route: 'website' as AppRoute, icon: Globe },
          { label: 'Message Analyzer', route: 'messages' as AppRoute, icon: MessageSquareWarning },
          { label: 'Email Security', route: 'email' as AppRoute, icon: Mail },
          { label: 'QR Scanner', route: 'qr' as AppRoute, icon: QrCode },
          { label: 'Identity Checker', route: 'identity' as AppRoute, icon: Phone },
          { label: 'AI Copilot', route: 'copilot' as AppRoute, icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] hover:border-[var(--tl-border-strong)] transition-colors text-left"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className="w-3.5 h-3.5 text-[var(--tl-accent)] shrink-0" />
                <span className="text-xs font-medium text-[var(--tl-text)] truncate">
                  {item.label}
                </span>
              </span>
              <ArrowRight className="w-3 h-3 text-[var(--tl-text-muted)] shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Restrained Analytics Section */}
      <section className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-medium text-[var(--tl-text)]">
                Scan Activity Over Time
              </h2>
              <p className="text-[11px] text-[var(--tl-text-muted)]">
                Recorded scans vs flagged threats
              </p>
            </div>
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
              {(['weekly', 'monthly'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMode(m)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    trendMode === m
                      ? 'bg-[var(--tl-surface)] text-[var(--tl-text)]'
                      : 'text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]'
                  }`}
                >
                  {m === 'weekly' ? '7d' : '14d'}
                </button>
              ))}
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityTrend}>
                <defs>
                  <linearGradient id="tlScanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6878F5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#6878F5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#687386' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#687386' }}
                  axisLine={false}
                  tickLine={false}
                  width={26}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--tl-bg-secondary)',
                    borderColor: 'var(--tl-border-strong)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: 'var(--tl-text)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scans"
                  name="Total Scans"
                  stroke="#6878F5"
                  fillOpacity={1}
                  fill="url(#tlScanFill)"
                  strokeWidth={1.75}
                />
                <Area
                  type="monotone"
                  dataKey="threats"
                  name="Flagged"
                  stroke="#E36C75"
                  fillOpacity={0}
                  strokeWidth={1.75}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 sm:p-5 flex flex-col">
          <h2 className="text-sm font-medium text-[var(--tl-text)]">
            Threat Severity
          </h2>
          <p className="text-[11px] text-[var(--tl-text-muted)] mb-3">
            Distribution by risk tier
          </p>
          {history.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center py-8 text-xs text-[var(--tl-text-muted)]">
              Run a scan to populate severity metrics.
            </div>
          ) : (
            <>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistribution.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={38}
                      outerRadius={60}
                      paddingAngle={2}
                    >
                      {riskDistribution
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--tl-bg-secondary)',
                        borderColor: 'var(--tl-border-strong)',
                        borderRadius: '6px',
                        fontSize: '12px',
                        color: 'var(--tl-text)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] mt-2">
                {riskDistribution.map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between px-2 py-1 rounded border border-[var(--tl-border)] bg-[var(--tl-bg)]"
                  >
                    <span className="flex items-center gap-1.5 text-[var(--tl-text-secondary)]">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      {d.name}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[var(--tl-text)]">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-3 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 sm:p-5 flex flex-col">
          <h2 className="text-sm font-medium text-[var(--tl-text)]">
            Scam Categories
          </h2>
          <p className="text-[11px] text-[var(--tl-text-muted)] mb-3">
            Top classified threat patterns
          </p>
          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center py-8 text-xs text-[var(--tl-text-muted)]">
              Categories appear after your first investigation.
            </div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} layout="vertical">
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={105}
                    tick={{ fontSize: 11, fill: '#929BAA' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--tl-bg-secondary)',
                      borderColor: 'var(--tl-border-strong)',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: 'var(--tl-text)',
                    }}
                  />
                  <Bar dataKey="count" fill="#6878F5" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity Table + Security Insights */}
      <section className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--tl-border)] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--tl-text)]">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
            >
              View All History
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-[var(--tl-text-secondary)]">
                No scans stored in your local vault yet. Start an investigation or inspect a sample case.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('scanner')}
                  className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium"
                >
                  Run First Scan
                </button>
                <button
                  type="button"
                  onClick={onOpenSampleReport}
                  className="px-3.5 py-1.5 rounded-md border border-[var(--tl-border)] hover:bg-[var(--tl-surface)] text-xs font-medium text-[var(--tl-text)]"
                >
                  Open Sample Report
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-muted)]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Type</th>
                    <th className="py-2.5 px-3 font-medium">Submitted Content</th>
                    <th className="py-2.5 px-3 font-medium text-right">Risk</th>
                    <th className="py-2.5 px-3 font-medium">Verdict</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--tl-border)]">
                  {history.slice(0, 6).map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--tl-surface)]/50 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-[11px] uppercase text-[var(--tl-text-muted)] whitespace-nowrap">
                        {item.submissionType.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 px-3 max-w-[220px]">
                        <div className="font-medium text-[var(--tl-text)] truncate">
                          {item.submissionLabel}
                        </div>
                        <div className="text-[11px] text-[var(--tl-text-muted)] truncate">
                          {item.scam_category}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[var(--tl-text)]">
                        {item.risk_score}
                      </td>
                      <td className="py-2.5 px-3">
                        <VerdictLabel
                          verdict={item.verdict}
                          riskLevel={item.risk_level}
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--tl-text-muted)] whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenReport(item)}
                          className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 sm:p-5">
            <h2 className="text-sm font-medium text-[var(--tl-text)] mb-3">
              Security Insights
            </h2>
            <ul className="space-y-2.5 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
              {securityInsights.map((insight, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-[var(--tl-accent)] shrink-0 mt-0.5" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-[var(--tl-text)]">
                Active Threat Catalog
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('intel')}
                className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
              >
                Intel
              </button>
            </div>
            <div className="space-y-2.5">
              {EDUCATIONAL_THREAT_PATTERNS.slice(0, 3).map((pat) => (
                <div
                  key={pat.id}
                  className="pb-2.5 border-b last:border-b-0 last:pb-0 border-[var(--tl-border)]"
                >
                  <div className="text-xs font-medium text-[var(--tl-text)]">
                    {pat.title}
                  </div>
                  <div className="text-[11px] text-[var(--tl-text-muted)] mt-0.5">
                    {pat.category} · {pat.region}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
