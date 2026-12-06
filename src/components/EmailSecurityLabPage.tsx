import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Mail,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type {
  EmailAuthStatus,
  PrivacySettings,
  ScanReport,
} from '../types/trustlens';
import { parseRawEmailContent } from '../utils/emailParser';
import { analyzeEmail, ApiRequestError } from '../utils/api';
import { GeminiSetupNotice } from './RiskVisuals';

const SAMPLE_PHISH_EMAIL = `From: "HDFC Bank Security Team" <alert-desk@hdfc-kyc-support.xyz>
Reply-To: verify-claims@gmail.com
Return-Path: <bounce@mailer-relay.top>
Subject: URGENT: Your Debit Card & NetBanking Access Restricted
Authentication-Results: mx.google.com; spf=fail (sender IP not authorized); dkim=none; dmarc=fail
Received: from unknown-host (198.51.100.42) by mx.example.com

Dear Valued Customer,
We noticed unusual login activity. Your account will be suspended within 4 hours unless you verify your PAN & OTP here:
https://hdfc-kyc-support.xyz/verify-account
Attached: KYC_Form_Update.html`;

function AuthCard({
  label,
  status,
  sourceNote,
}: {
  label: string;
  status: EmailAuthStatus;
  sourceNote: string;
}) {
  const isPass = status === 'pass';
  const isFail = status === 'fail' || status === 'softfail';
  const colorClass = isPass
    ? 'border-[var(--tl-success)]/30 bg-[var(--tl-success-soft)] text-[var(--tl-success)]'
    : isFail
      ? 'border-[var(--tl-critical)]/30 bg-[var(--tl-critical-soft)] text-[var(--tl-critical)]'
      : 'border-[var(--tl-warning)]/30 bg-[var(--tl-warning-soft)] text-[var(--tl-warning)]';
  const Icon = isPass ? CheckCircle2 : isFail ? XCircle : HelpCircle;

  return (
    <div className={`rounded-lg border p-4 ${colorClass}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">{label}</span>
        <Icon className="w-4 h-4" />
      </div>
      <div className="mt-2 text-lg font-semibold font-mono uppercase">
        {status}
      </div>
      <div className="mt-1 text-[11px] opacity-80">{sourceNote}</div>
    </div>
  );
}

export function EmailSecurityLabPage({
  privacySettings,
  onScanComplete,
  onOpenSampleReport,
}: {
  privacySettings: PrivacySettings;
  onScanComplete: (report: ScanReport, snippet: string) => void;
  onOpenSampleReport: () => void;
}) {
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsedHeaders = useMemo(
    () => (content.trim() ? parseRawEmailContent(content) : null),
    [content]
  );

  const handleFileChange = async (picked: File | null) => {
    if (!picked) return;
    setFile(picked);
    try {
      const text = await picked.text();
      setContent(text.slice(0, 60_000));
    } catch {
      // keep file for upload
    }
  };

  const handleAnalyze = async () => {
    if (!content.trim() && !file) {
      setErrorMsg('Paste an email, raw headers, or upload an .eml file.');
      return;
    }
    setErrorMsg(null);
    setGeminiMissing(false);
    setLoading(true);
    try {
      const report = await analyzeEmail({
        content,
        allowExternalIntel: privacySettings.defaultExternalIntelConsent,
        file,
      });
      onScanComplete(report, content);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Email analysis failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[var(--tl-text)]">
              Email Security Lab
            </h1>
            <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
              Forensic inspection of sender headers, SPF/DKIM/DMARC authentication, Reply-To mismatches, and phishing cues.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept=".eml,.txt"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Upload .EML</span>
            </button>
            <button
              type="button"
              onClick={() => setContent(SAMPLE_PHISH_EMAIL)}
              className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)] text-xs font-medium"
            >
              Load Phishing Sample
            </button>
          </div>
        </div>

        <textarea
          rows={9}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste complete raw email source (headers + body) or email text..."
          aria-label="Raw email content and headers"
          className="w-full rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 text-xs font-mono text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
        />

        {errorMsg && (
          <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3 text-xs text-[var(--tl-critical)]">
            {errorMsg}
          </div>
        )}

        {geminiMissing && (
          <GeminiSetupNotice
            message="Live Gemini AI phishing analysis requires GEMINI_API_KEY. Header-parsed SPF/DKIM/DMARC forensics remain visible below."
            onViewSample={onOpenSampleReport}
          />
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="px-4 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{loading ? 'Analysing Email...' : 'Run Email Forensic Analysis'}</span>
          </button>
        </div>
      </div>

      {parsedHeaders && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3.5">
            <AuthCard
              label="SPF (Sender Policy Framework)"
              status={parsedHeaders.spf}
              sourceNote="Parsed from Authentication-Results"
            />
            <AuthCard
              label="DKIM (DomainKeys Identified Mail)"
              status={parsedHeaders.dkim}
              sourceNote="Parsed from Authentication-Results"
            />
            <AuthCard
              label="DMARC (Domain Alignment)"
              status={parsedHeaders.dmarc}
              sourceNote="Parsed from Authentication-Results"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3 text-xs">
              <div className="font-medium text-sm text-[var(--tl-text)]">
                Extracted Envelope &amp; Identity Headers
              </div>
              <div className="font-mono text-[11px] space-y-1.5 text-[var(--tl-text-secondary)] break-all">
                <div>Display Name: {parsedHeaders.displayName || '—'}</div>
                <div>From: {parsedHeaders.from || '—'}</div>
                <div>Reply-To: {parsedHeaders.replyTo || '—'}</div>
                <div>Return-Path: {parsedHeaders.returnPath || '—'}</div>
                <div>Subject: {parsedHeaders.subject || '—'}</div>
                <div>
                  Attachments: {parsedHeaders.attachmentNames.join(', ') || 'None'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3 text-xs">
              <div className="font-medium text-sm text-[var(--tl-text)]">
                Spoofing &amp; Domain Mismatch Checks
              </div>
              {parsedHeaders.domainMismatch ? (
                <div className="space-y-2">
                  {parsedHeaders.mismatchDetails.map((detail, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 p-3 rounded-md border border-[var(--tl-critical)]/30 bg-[var(--tl-critical-soft)] text-[var(--tl-critical)]"
                    >
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-start gap-2 text-[var(--tl-text-secondary)]">
                  <AlertTriangle className="w-4 h-4 text-[var(--tl-warning)] shrink-0 mt-0.5" />
                  <span>
                    No explicit From / Reply-To mismatch detected in pasted headers. Paste full raw email headers for complete checks.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
