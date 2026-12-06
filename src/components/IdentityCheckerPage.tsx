import React, { useState } from 'react';
import { CheckCircle2, Info, Phone, ScanSearch, XCircle } from 'lucide-react';
import type { ScanReport } from '../types/trustlens';
import { ApiRequestError, checkIdentity } from '../utils/api';
import { GeminiSetupNotice } from './RiskVisuals';

export function IdentityCheckerPage({
  onScanComplete,
  onOpenSampleReport,
}: {
  onScanComplete: (report: ScanReport, snippet: string) => void;
  onOpenSampleReport: () => void;
}) {
  const [identityType, setIdentityType] = useState<'phone' | 'upi' | 'email' | 'social'>('phone');
  const [identifier, setIdentifier] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMsg('Enter a phone number, UPI ID, email, or profile text to check.');
      return;
    }
    setErrorMsg(null);
    setGeminiMissing(false);
    setLoading(true);
    try {
      const report = await checkIdentity({
        identityType,
        identifier: identifier.trim(),
        contextNotes: contextNotes.trim(),
      });
      onScanComplete(report, `${identifier}\n${contextNotes}`);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Identity check failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto grid lg:grid-cols-12 gap-5">
      <section className="lg:col-span-7 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--tl-text)]">
            Phone &amp; Identity Checker
          </h1>
          <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
            Investigate suspicious phone numbers, UPI IDs, sender emails, or social profiles using contextual warning patterns.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                { id: 'phone', label: 'Phone Number' },
                { id: 'upi', label: 'UPI ID' },
                { id: 'email', label: 'Email Address' },
                { id: 'social', label: 'Social Profile' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setIdentityType(tab.id)}
                className={`py-2 px-2.5 rounded-md text-xs font-medium border transition-colors ${
                  identityType === tab.id
                    ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                    : 'border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="identity-input"
              className="block text-xs font-medium text-[var(--tl-text-secondary)] mb-1.5"
            >
              {identityType === 'phone'
                ? 'Phone Number'
                : identityType === 'upi'
                  ? 'UPI ID / VPA'
                  : identityType === 'email'
                    ? 'Email Address'
                    : 'Social Profile Bio / Handle'}
            </label>
            <input
              id="identity-input"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                identityType === 'phone'
                  ? '+91 98XXXXXXXX'
                  : identityType === 'upi'
                    ? 'example@okicici'
                    : identityType === 'email'
                      ? 'support@domain.com'
                      : '@handle or profile bio text'
              }
              className="w-full px-3.5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[13px] font-mono text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="identity-context"
              className="block text-xs font-medium text-[var(--tl-text-secondary)] mb-1.5"
            >
              What did they say or ask for? (Context improves assessment accuracy)
            </label>
            <textarea
              id="identity-context"
              rows={5}
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              placeholder="e.g., Claimed to be bank customer care found on search, asked me to install AnyDesk or pay ₹10 to verify refund..."
              className="w-full rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
            />
          </div>

          {errorMsg && (
            <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3 text-xs text-[var(--tl-critical)]">
              {errorMsg}
            </div>
          )}

          {geminiMissing && (
            <GeminiSetupNotice
              message="Contextual AI identity investigation requires GEMINI_API_KEY."
              onViewSample={onOpenSampleReport}
            />
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setIdentityType('upi');
                setIdentifier('customercare-helpdesk@ybl');
                setContextNotes(
                  'Caller found from search result claimed to refund ₹2,400 from my bank and asked me to approve a collect request with my UPI PIN.'
                );
              }}
              className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
            >
              Load Fake Customer Care Example
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2"
            >
              <ScanSearch className="w-3.5 h-3.5" />
              <span>{loading ? 'Checking...' : 'Evaluate Identity Risk'}</span>
            </button>
          </div>
        </form>
      </section>

      <aside className="lg:col-span-5 space-y-4">
        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-medium text-sm text-[var(--tl-text)]">
            <Phone className="w-4 h-4 text-[var(--tl-accent)]" />
            <span>Check Coverage &amp; Transparency</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--tl-success)] shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-[var(--tl-text)]">
                  Performed: Contextual &amp; Format Forensics
                </div>
                <p className="text-[var(--tl-text-secondary)] mt-0.5 leading-relaxed">
                  Detects fake customer-care impersonation, deceptive UPI handle naming, remote-access requests, and collect-request lures.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <XCircle className="w-4 h-4 text-[var(--tl-text-muted)] shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-[var(--tl-text)]">
                  Not Performed: Private Telecom / Bank KYC Lookup
                </div>
                <p className="text-[var(--tl-text-secondary)] mt-0.5 leading-relaxed">
                  TRUSTLENS AI cannot identify private owners of phone numbers or UPI IDs without an authorized registry provider.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--tl-border)] flex items-start gap-2 text-[var(--tl-text-muted)] leading-relaxed">
            <Info className="w-4 h-4 text-[var(--tl-warning)] shrink-0 mt-0.5" />
            <span>
              An unknown number or email is never labeled fraudulent merely for being unrecognized. Supply interaction context above.
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
