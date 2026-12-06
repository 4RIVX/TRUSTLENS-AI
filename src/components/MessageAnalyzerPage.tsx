import React, { useMemo, useState } from 'react';
import { MessageSquareWarning, ScanSearch, ShieldAlert } from 'lucide-react';
import type {
  PrivacySettings,
  ProviderHealthStatus,
  ScanCategory,
  ScanReport,
} from '../types/trustlens';
import { evaluateDeterministicRules } from '../utils/scamRules';
import { ApiRequestError, runUniversalAnalysis } from '../utils/api';
import { GeminiSetupNotice, ScanProgressSequence } from './RiskVisuals';

export function MessageAnalyzerPage({
  privacySettings,
  health,
  onScanComplete,
  onOpenSampleReport,
}: {
  privacySettings: PrivacySettings;
  health: ProviderHealthStatus | null;
  onScanComplete: (report: ScanReport, snippet: string) => void;
  onOpenSampleReport: () => void;
}) {
  const [channel, setChannel] = useState<ScanCategory>('whatsapp');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);

  const liveRules = useMemo(
    () => (text.trim() ? evaluateDeterministicRules(text, channel) : null),
    [text, channel]
  );

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setErrorMsg('Paste a suspicious SMS, WhatsApp, Telegram, or ad text first.');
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
      const report = await runUniversalAnalysis({
        category: channel,
        content: text,
        allowExternalIntel: privacySettings.defaultExternalIntelConsent,
      });
      window.clearInterval(timer);
      onScanComplete(report, text);
    } catch (err) {
      window.clearInterval(timer);
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Message analysis failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-5">
      <section className="lg:col-span-7 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--tl-text)]">
            Message Analyzer
          </h1>
          <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
            Inspect SMS, WhatsApp, Telegram, social DMs, job offers, and loan texts for psychological manipulation and scam indicators.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'whatsapp', label: 'WhatsApp' },
              { id: 'sms', label: 'SMS' },
              { id: 'social_message', label: 'Telegram / Social DM' },
              { id: 'job_offer', label: 'Job Offer' },
              { id: 'investment', label: 'Investment Group' },
              { id: 'loan_offer', label: 'Instant Loan' },
            ] as const
          ).map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChannel(ch.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                channel === ch.id
                  ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                  : 'border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the exact suspicious message here..."
          aria-label="Suspicious message text"
          className="w-full rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              setText(
                'Dear Customer, your electricity connection will be disconnected tonight at 9:30 PM because your last month bill was not updated. Call officer +91 9811223344 and install QuickSupport immediately.'
              )
            }
            className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
          >
            Load Electricity Cutoff Scam Example
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="px-4 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            <span>{loading ? 'Analysing...' : 'Run Full AI Analysis'}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3 text-xs text-[var(--tl-critical)]">
            {errorMsg}
          </div>
        )}

        {geminiMissing && (
          <GeminiSetupNotice
            message="Live Gemini AI analysis requires GEMINI_API_KEY. Live deterministic signal cues are shown on the right."
            onViewSample={onOpenSampleReport}
          />
        )}

        {loading && (
          <ScanProgressSequence
            activeStage={stage}
            externalProvidersEnabled={Boolean(
              privacySettings.defaultExternalIntelConsent &&
                health?.providers.googleWebRisk
            )}
          />
        )}
      </section>

      <aside className="lg:col-span-5 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquareWarning className="w-4 h-4 text-[var(--tl-warning)]" />
          <h2 className="text-sm font-medium text-[var(--tl-text)]">
            Live Signal &amp; Pattern Preview
          </h2>
        </div>

        {!liveRules ? (
          <p className="text-xs text-[var(--tl-text-muted)] leading-relaxed">
            Paste a message on the left to extract URLs, UPI handles, phone numbers, and social-engineering cues in real time before running full AI assessment.
          </p>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)] flex items-center justify-between">
              <span className="text-[var(--tl-text-secondary)]">
                Deterministic Heuristic Score
              </span>
              <span className="font-mono font-semibold tabular-nums text-base text-[var(--tl-text)]">
                {liveRules.score} / 100
              </span>
            </div>

            <div>
              <div className="font-medium text-[var(--tl-text)] mb-2">
                Detected Rule Triggers ({liveRules.redFlags.length})
              </div>
              {liveRules.redFlags.length === 0 ? (
                <p className="text-[var(--tl-text-muted)]">
                  No deterministic triggers matched yet. Full AI analysis checks nuanced context.
                </p>
              ) : (
                <div className="space-y-2">
                  {liveRules.redFlags.map((rf, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-md border border-[var(--tl-warning)]/30 bg-[var(--tl-warning-soft)] space-y-1"
                    >
                      <div className="font-medium text-[var(--tl-text)]">
                        {rf.title}
                      </div>
                      <div className="text-[var(--tl-text-secondary)]">
                        {rf.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {liveRules.socialEngineering.length > 0 && (
              <div>
                <div className="font-medium text-[var(--tl-text)] mb-2">
                  Social Engineering Cues
                </div>
                <div className="space-y-2">
                  {liveRules.socialEngineering.map((se, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-[var(--tl-text-secondary)]"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-[var(--tl-critical)] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium text-[var(--tl-text)]">
                          {se.technique}:
                        </span>{' '}
                        {se.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
