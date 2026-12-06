import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import { EMERGENCY_SCENARIOS } from '../data/scamCatalog';

export function EmergencyAssistancePage() {
  const [selectedId, setSelectedId] = useState(EMERGENCY_SCENARIOS[0].id);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [incidentDate, setIncidentDate] = useState('');
  const [amountLost, setAmountLost] = useState('');
  const [txnRef, setTxnRef] = useState('');
  const [suspectContact, setSuspectContact] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const scenario =
    EMERGENCY_SCENARIOS.find((s) => s.id === selectedId) ||
    EMERGENCY_SCENARIOS[0];

  const toggleStep = (stepKey: string) => {
    setCompletedSteps((prev) => ({ ...prev, [stepKey]: !prev[stepKey] }));
  };

  const handleCopySummary = async () => {
    const text = [
      'CYBER FRAUD INCIDENT SUMMARY (Prepared via TRUSTLENS AI)',
      `Scenario: ${scenario.title}`,
      `Date/Time: ${incidentDate || 'Not specified'}`,
      `Amount Involved: ${amountLost || 'Not specified'}`,
      `UTR / Transaction Reference: ${txnRef || 'Not specified'}`,
      `Suspect Phone / UPI / Link: ${suspectContact || 'Not specified'}`,
      `Details: ${summaryNotes || 'N/A'}`,
      '',
      'Prepared for personal reporting on https://cybercrime.gov.in/ or 1930 helpline.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <section className="rounded-lg border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[var(--tl-critical)] text-xs font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>Immediate Scam Response &amp; Official Reporting</span>
          </div>
          <h1 className="text-xl font-semibold text-[var(--tl-text)]">
            Emergency Assistance
          </h1>
          <p className="text-xs text-[var(--tl-text-secondary)] max-w-2xl leading-relaxed">
            Select what occurred below for prioritized containment steps. TRUSTLENS AI never asks for passwords, OTPs, or UPI PINs, and does not submit reports on your behalf.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href="tel:1930"
            className="px-3.5 py-2 rounded-md bg-[var(--tl-critical)] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Call 1930 (India Helpline)</span>
          </a>
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-md bg-[var(--tl-text)] text-[var(--tl-bg)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <span>cybercrime.gov.in</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="https://sachet.rbi.org.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-md border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] text-[var(--tl-text)] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <span>RBI Sachet</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-5">
        <aside className="lg:col-span-4 space-y-1.5">
          <div className="text-xs font-medium text-[var(--tl-text-muted)] px-1 mb-1">
            Select Situation
          </div>
          {EMERGENCY_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedId(sc.id)}
              className={`w-full text-left p-3.5 rounded-md border transition-colors ${
                sc.id === scenario.id
                  ? 'border-[var(--tl-critical)] bg-[var(--tl-critical-soft)] text-[var(--tl-text)]'
                  : 'border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface)]/50'
              }`}
            >
              <div className="text-[10.5px] font-mono text-[var(--tl-critical)]">
                {sc.urgency}
              </div>
              <div className="text-xs font-semibold text-[var(--tl-text)] mt-0.5">
                {sc.title}
              </div>
            </button>
          ))}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
            <div>
              <div className="text-[11px] font-mono text-[var(--tl-critical)] font-semibold">
                {scenario.urgency}
              </div>
              <h2 className="text-lg font-semibold text-[var(--tl-text)] mt-1">
                {scenario.title}
              </h2>
              <p className="text-xs text-[var(--tl-text-secondary)] mt-1">
                {scenario.summary}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {scenario.steps.map((step, idx) => {
                const key = `${scenario.id}_${idx}`;
                const checked = Boolean(completedSteps[key]);
                return (
                  <label
                    key={key}
                    className="flex items-start gap-3 p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] cursor-pointer text-xs sm:text-[13px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStep(key)}
                      className="mt-0.5 rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
                    />
                    <span
                      className={
                        checked
                          ? 'line-through text-[var(--tl-text-muted)]'
                          : 'text-[var(--tl-text)]'
                      }
                    >
                      <strong className="font-mono mr-1.5">{idx + 1}.</strong>
                      {step}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-[var(--tl-text)]">
                  Incident Summary Builder
                </h2>
                <p className="text-xs text-[var(--tl-text-muted)]">
                  Never enter passwords, OTPs, CVVs, or UPI PINs here. Keep only reference fields.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copied Summary' : 'Copy Incident Summary'}</span>
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                placeholder="Date & approximate time"
                aria-label="Incident date and time"
                className="px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
              />
              <input
                type="text"
                value={amountLost}
                onChange={(e) => setAmountLost(e.target.value)}
                placeholder="Amount involved (e.g. ₹5,000)"
                aria-label="Amount involved"
                className="px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
              />
              <input
                type="text"
                value={txnRef}
                onChange={(e) => setTxnRef(e.target.value)}
                placeholder="UTR / Bank Transaction Reference ID"
                aria-label="Transaction reference ID"
                className="px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
              />
              <input
                type="text"
                value={suspectContact}
                onChange={(e) => setSuspectContact(e.target.value)}
                placeholder="Suspect phone number, UPI ID, or URL"
                aria-label="Suspect contact or link"
                className="px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
              />
            </div>
            <textarea
              rows={3}
              value={summaryNotes}
              onChange={(e) => setSummaryNotes(e.target.value)}
              placeholder="Brief sequence of events..."
              aria-label="Sequence of events"
              className="w-full px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
            />
            <div className="flex items-center gap-2 text-[11px] text-[var(--tl-text-muted)]">
              <ShieldAlert className="w-3.5 h-3.5 text-[var(--tl-warning)] shrink-0" />
              <span>This summary stays strictly in your browser until you copy it.</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
