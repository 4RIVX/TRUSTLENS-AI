import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { RiskLevel, VerdictType } from '../types/trustlens';

export function getRiskPalette(level: RiskLevel) {
  switch (level) {
    case 'critical':
      return {
        label: 'CRITICAL RISK',
        shortLabel: 'Critical',
        stroke: '#E36C75',
        text: 'text-[var(--tl-critical)]',
        bg: 'bg-[var(--tl-critical-soft)]',
        border: 'border-[var(--tl-critical)]/30',
      };
    case 'high':
      return {
        label: 'HIGH RISK',
        shortLabel: 'High',
        stroke: '#E88B54',
        text: 'text-[#D96A2B] dark:text-[#F0945E]',
        bg: 'bg-[#E88B54]/12',
        border: 'border-[#E88B54]/30',
      };
    case 'medium':
      return {
        label: 'SUSPICIOUS',
        shortLabel: 'Suspicious',
        stroke: '#E8AD54',
        text: 'text-[var(--tl-warning)]',
        bg: 'bg-[var(--tl-warning-soft)]',
        border: 'border-[var(--tl-warning)]/30',
      };
    case 'low':
      return {
        label: 'LOW RISK',
        shortLabel: 'Safe / Low',
        stroke: '#29C48A',
        text: 'text-[var(--tl-success)]',
        bg: 'bg-[var(--tl-success-soft)]',
        border: 'border-[var(--tl-success)]/30',
      };
    default:
      return {
        label: 'INSUFFICIENT EVIDENCE',
        shortLabel: 'Unknown',
        stroke: '#687386',
        text: 'text-[var(--tl-text-muted)]',
        bg: 'bg-[var(--tl-surface)]',
        border: 'border-[var(--tl-border)]',
      };
  }
}

export function VerdictLabel({
  verdict,
  riskLevel,
}: {
  verdict: VerdictType;
  riskLevel: RiskLevel;
}) {
  const palette = getRiskPalette(riskLevel);
  const Icon =
    riskLevel === 'critical'
      ? AlertOctagon
      : riskLevel === 'high'
        ? ShieldAlert
        : riskLevel === 'medium'
          ? AlertTriangle
          : riskLevel === 'low'
            ? ShieldCheck
            : HelpCircle;

  const verdictText =
    verdict === 'likely_scam'
      ? 'Likely Scam'
      : verdict === 'suspicious'
        ? 'Suspicious'
        : verdict === 'likely_safe'
          ? 'No Threat Found'
          : 'Insufficient Evidence';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap ${palette.bg} ${palette.border} ${palette.text}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{verdictText}</span>
    </span>
  );
}

export function RiskScoreGauge({
  score,
  riskLevel,
}: {
  score: number;
  riskLevel: RiskLevel;
}) {
  const palette = getRiskPalette(riskLevel);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <svg
          className="w-32 h-32 -rotate-90"
          viewBox="0 0 124 124"
          aria-label={`Estimated risk score ${clamped} out of 100`}
        >
          <circle
            cx="62"
            cy="62"
            r={radius}
            fill="none"
            stroke="var(--tl-border)"
            strokeWidth="7"
          />
          <circle
            cx="62"
            cy="62"
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`text-3xl font-semibold font-mono tabular-nums tracking-tight ${palette.text}`}
          >
            {clamped}
          </span>
          <span className="text-[10.5px] font-mono text-[var(--tl-text-muted)]">
            / 100
          </span>
        </div>
      </div>
      <div
        className={`mt-2 text-[11px] font-mono font-semibold tracking-wider ${palette.text}`}
      >
        {palette.label}
      </div>
      <p className="mt-1 text-[11px] text-center text-[var(--tl-text-muted)] max-w-[190px] leading-snug">
        Risk assessment index based on extracted signals.
      </p>
    </div>
  );
}

export function WorkflowStageHeader({
  currentStep,
}: {
  currentStep: 1 | 2 | 3;
}) {
  const steps = [
    { step: 1, title: 'Submission', desc: 'Input & PII protection' },
    { step: 2, title: 'Analysis', desc: 'Heuristics, DNS & Gemini AI' },
    { step: 3, title: 'Investigation Report', desc: 'Verdict & response plan' },
  ] as const;

  return (
    <div
      className="grid grid-cols-3 gap-2 sm:gap-3 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-2.5 sm:p-3"
      aria-label="Investigation workflow progress"
    >
      {steps.map((item) => {
        const done = currentStep > item.step;
        const active = currentStep === item.step;
        return (
          <div
            key={item.step}
            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md transition-colors ${
              active
                ? 'bg-[var(--tl-accent-soft)] border border-[var(--tl-accent)]/30'
                : done
                  ? 'bg-[var(--tl-surface)]/70 border border-transparent'
                  : 'border border-transparent opacity-60'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 ${
                done
                  ? 'bg-[var(--tl-success-soft)] text-[var(--tl-success)]'
                  : active
                    ? 'bg-[var(--tl-accent)] text-white'
                    : 'bg-[var(--tl-surface)] text-[var(--tl-text-muted)]'
              }`}
            >
              {done ? '✓' : item.step}
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[var(--tl-text)] truncate">
                {item.title}
              </div>
              <div className="hidden sm:block text-[10.5px] text-[var(--tl-text-muted)] truncate">
                {item.desc}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SCAN_STAGES = [
  'Analysing submitted content',
  'Extracting suspicious indicators',
  'Identifying social-engineering patterns',
  'Checking available threat intelligence',
  'Calculating risk assessment',
  'Generating safety recommendations',
];

export function ScanProgressSequence({
  activeStage,
  externalProvidersEnabled,
}: {
  activeStage: number;
  externalProvidersEnabled: boolean;
}) {
  return (
    <div
      className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--tl-text)]">
            Investigation Pipeline Active
          </h3>
          <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
            {externalProvidersEnabled
              ? 'Combining deterministic indicator parsing, Gemini multimodal analysis, and consented threat intelligence.'
              : 'Running deterministic indicator extraction and Gemini AI inspection.'}
          </p>
        </div>
        <Loader2 className="w-4 h-4 text-[var(--tl-accent)] animate-spin shrink-0" />
      </div>

      <div className="space-y-2">
        {SCAN_STAGES.map((label, idx) => {
          const isDone = idx < activeStage;
          const isCurrent = idx === activeStage;
          return (
            <div
              key={label}
              className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors ${
                isCurrent
                  ? 'border-[var(--tl-accent)]/40 bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                  : isDone
                    ? 'border-[var(--tl-success)]/25 bg-[var(--tl-success-soft)]/50 text-[var(--tl-text-secondary)]'
                    : 'border-[var(--tl-border)] text-[var(--tl-text-muted)]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)] shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 text-[var(--tl-accent)] animate-spin shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-[var(--tl-border-strong)] inline-block shrink-0" />
                )}
                <span>{label}</span>
              </div>
              <span className="text-[11px] font-mono tabular-nums">
                {isDone ? 'Done' : isCurrent ? 'Active' : 'Queued'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GeminiSetupNotice({
  message,
  onViewSample,
}: {
  message: string;
  onViewSample?: () => void;
}) {
  return (
    <div className="rounded-lg border border-[var(--tl-warning)]/35 bg-[var(--tl-warning-soft)] p-4 text-xs">
      <div className="flex items-start gap-3">
        <Info className="w-4 h-4 text-[var(--tl-warning)] shrink-0 mt-0.5" />
        <div className="space-y-2 flex-1">
          <div className="font-semibold text-[var(--tl-text)]">
            Live Gemini AI Analysis Unavailable
          </div>
          <p className="text-[var(--tl-text-secondary)] leading-relaxed">
            {message} Configure{' '}
            <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--tl-surface)] border border-[var(--tl-border)]">
              GEMINI_API_KEY
            </code>{' '}
            in AI Studio Secrets to activate live AI investigation. TRUSTLENS AI never fabricates verdicts when credentials are unavailable.
          </p>
          {onViewSample && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onViewSample}
                className="px-3 py-1.5 rounded-md bg-[var(--tl-text)] text-[var(--tl-bg)] text-xs font-medium hover:opacity-90 transition-opacity"
              >
                View Sample Investigation Report
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
