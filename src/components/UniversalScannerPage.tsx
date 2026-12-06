import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  FileText,
  Globe,
  Image as ImageIcon,
  Landmark,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  ScanSearch,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type {
  PrivacySettings,
  ProviderHealthStatus,
  ScanCategory,
  ScanReport,
} from '../types/trustlens';
import { detectSensitivePii, redactSensitivePii } from '../utils/piiDetector';
import { ApiRequestError, runUniversalAnalysis } from '../utils/api';
import {
  GeminiSetupNotice,
  ScanProgressSequence,
  WorkflowStageHeader,
} from './RiskVisuals';

const CATEGORY_OPTIONS: Array<{
  id: ScanCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'url', label: 'Suspicious URL', icon: Globe },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { id: 'sms', label: 'SMS Alert', icon: MessageSquare },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'upi_payment', label: 'UPI / Payment', icon: Banknote },
  { id: 'qr_code', label: 'QR Code', icon: QrCode },
  { id: 'screenshot', label: 'Screenshot', icon: ImageIcon },
  { id: 'job_offer', label: 'Job Offer', icon: Briefcase },
  { id: 'investment', label: 'Investment', icon: TrendingUp },
  { id: 'loan_offer', label: 'Loan Offer', icon: Landmark },
  { id: 'shopping_offer', label: 'Shopping Deal', icon: ShoppingBag },
  { id: 'instagram_ad', label: 'Instagram Ad', icon: ImageIcon },
  { id: 'facebook_ad', label: 'Facebook Ad', icon: ImageIcon },
  { id: 'social_message', label: 'Social DM', icon: MessageSquare },
  { id: 'pdf', label: 'PDF Document', icon: FileText },
  { id: 'image', label: 'Image File', icon: ImageIcon },
  { id: 'phone_number', label: 'Phone Number', icon: Phone },
  { id: 'email_headers', label: 'Email Headers', icon: Mail },
];

const QUICK_SCAM_EXAMPLES: Array<{
  label: string;
  category: ScanCategory;
  content: string;
}> = [
  {
    label: 'Bank KYC SMS',
    category: 'sms',
    content:
      'Dear Customer, your HDFC Bank account will be blocked in 2 hours due to incomplete PAN KYC. Update immediately at https://hdfc-kyc-verify.xyz/login or call +91 9800112233.',
  },
  {
    label: 'Digital Arrest Call',
    category: 'whatsapp',
    content:
      'CBI Cyber Crime Notice: A FedEx parcel linked to your Aadhaar contains illegal items. Join Skype video call for Digital Arrest verification and transfer ₹1,50,000 to RBI verification account immediately.',
  },
  {
    label: 'UPI Cashback QR',
    category: 'upi_payment',
    content:
      'Congratulations! Scan this QR or approve payment request upi://pay?pa=reward-claim99@ybl&pn=Cashback%20Refund&am=4999&tn=Receive%20Cashback and enter your UPI PIN to receive ₹4,999.',
  },
  {
    label: 'Telegram Task Job',
    category: 'job_offer',
    content:
      'Work from home opportunity! Earn ₹3,500–₹8,000 daily liking YouTube videos. Pay ₹1,000 refundable registration fee to join VIP Telegram group @hr_daily_payout.',
  },
];

interface UniversalScannerPageProps {
  initialCategory?: ScanCategory;
  initialContent?: string;
  initialFile?: File | null;
  privacySettings: PrivacySettings;
  health: ProviderHealthStatus | null;
  onScanComplete: (report: ScanReport, originalSnippet: string) => void;
  onOpenSampleReport: () => void;
}

export function UniversalScannerPage({
  initialCategory = 'whatsapp',
  initialContent = '',
  initialFile = null,
  privacySettings,
  health,
  onScanComplete,
  onOpenSampleReport,
}: UniversalScannerPageProps) {
  const [category, setCategory] = useState<ScanCategory>(initialCategory);
  const [content, setContent] = useState(initialContent);
  const [file, setFile] = useState<File | null>(initialFile);
  const [dragActive, setDragActive] = useState(false);
  const [allowExternalIntel, setAllowExternalIntel] = useState(
    privacySettings.defaultExternalIntelConsent
  );
  const [scanning, setScanning] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCategory(initialCategory);
    if (initialContent) setContent(initialContent);
    if (initialFile) setFile(initialFile);
  }, [initialCategory, initialContent, initialFile]);

  const piiFindings = useMemo(() => detectSensitivePii(content), [content]);

  const hasAnyExternalProvider = Boolean(
    health?.providers.googleWebRisk ||
      health?.providers.urlscan ||
      health?.providers.phishtank ||
      health?.providers.virustotal
  );

  const handleFilePicked = (picked: File | null) => {
    if (!picked) return;
    if (picked.size > 8 * 1024 * 1024) {
      setErrorMsg('File exceeds 8 MB limit. Please upload a smaller screenshot, PDF, or EML file.');
      return;
    }
    setErrorMsg(null);
    setFile(picked);
    if (picked.type.startsWith('image/') && category === 'whatsapp') {
      setCategory('screenshot');
    } else if (picked.type === 'application/pdf') {
      setCategory('pdf');
    } else if (picked.name.toLowerCase().endsWith('.eml')) {
      setCategory('email');
    }
  };

  const handleAnalyze = async () => {
    if (!content.trim() && !file) {
      setErrorMsg('Paste a message, URL, email, or upload a screenshot/file before scanning.');
      return;
    }
    setErrorMsg(null);
    setGeminiMissing(false);
    setScanning(true);
    setActiveStage(0);

    const stageTimer = window.setInterval(() => {
      setActiveStage((prev) => (prev < 5 ? prev + 1 : prev));
    }, 650);

    try {
      const payloadContent = privacySettings.autoRedactPiiBeforeSend
        ? redactSensitivePii(content)
        : content;
      const report = await runUniversalAnalysis({
        category,
        content: payloadContent,
        allowExternalIntel,
        file,
      });
      window.clearInterval(stageTimer);
      setActiveStage(6);
      onScanComplete(report, payloadContent);
    } catch (err) {
      window.clearInterval(stageTimer);
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to complete scan.'
        );
      }
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--tl-text)]">
            New Investigation
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--tl-text-secondary)]">
            Inspect URLs, messages, emails, screenshots, QR images, PDFs, or UPI payment links.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSampleReport}
          className="text-xs font-medium text-[var(--tl-accent)] hover:underline whitespace-nowrap"
        >
          View Sample Investigation Report
        </button>
      </div>

      {/* 3-Stage Investigation Workflow Indicator */}
      <WorkflowStageHeader currentStep={scanning ? 2 : 1} />

      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-5">
        <div>
          <div className="text-xs font-medium text-[var(--tl-text-secondary)] mb-2.5">
            1. Content Classification
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
            {CATEGORY_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs font-medium transition-colors text-left ${
                    selected
                      ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                      : 'border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      selected ? 'text-[var(--tl-accent)]' : 'text-[var(--tl-text-muted)]'
                    }`}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Example Loader */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--tl-text-muted)] mr-1">
            Load example:
          </span>
          {QUICK_SCAM_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setCategory(ex.category);
                setContent(ex.content);
                setErrorMsg(null);
              }}
              className="px-2.5 py-1 rounded border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text-secondary)] hover:border-[var(--tl-accent)] hover:text-[var(--tl-text)] transition-colors"
            >
              {ex.label}
            </button>
          ))}
        </div>

        {/* Text Input */}
        <div>
          <label
            htmlFor="universal-scan-textarea"
            className="block text-xs font-medium text-[var(--tl-text-secondary)] mb-2"
          >
            2. Suspicious Text, Link, Email Headers, or Payment Request
          </label>
          <textarea
            id="universal-scan-textarea"
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste message text, suspicious URL, UPI payment details, or raw email headers here..."
            className="w-full rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)] transition-colors"
          />
        </div>

        {/* PII Warning */}
        {piiFindings.length > 0 && (
          <div className="rounded-md border border-[var(--tl-warning)]/35 bg-[var(--tl-warning-soft)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[var(--tl-warning)] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--tl-text)]">
                  Sensitive Information Detected
                </div>
                <div className="text-[var(--tl-text-secondary)] mt-0.5">
                  Found: {piiFindings.map((f) => `${f.label} (${f.count})`).join(', ')}.
                  {privacySettings.autoRedactPiiBeforeSend
                    ? ' Auto-redaction is active and will mask OTPs/cards/Aadhaar before analysis.'
                    : ' Redact sensitive digits before submitting.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setContent((c) => redactSensitivePii(c))}
              className="px-3 py-1.5 rounded-md bg-[var(--tl-warning)] text-white text-xs font-medium whitespace-nowrap shrink-0 hover:opacity-90"
            >
              Redact PII Now
            </button>
          </div>
        )}

        {/* File Dropzone */}
        <div>
          <div className="text-xs font-medium text-[var(--tl-text-secondary)] mb-2">
            3. Optional File Attachment (Screenshot, QR Image, PDF, or .EML)
          </div>
          <div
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
            className={`rounded-md border border-dashed p-5 text-center transition-colors ${
              dragActive
                ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)]'
                : 'border-[var(--tl-border-strong)] bg-[var(--tl-bg)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf,.eml,.txt"
              onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            {file ? (
              <div className="flex items-center justify-between gap-4 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--tl-accent)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--tl-text)] truncate">
                      {file.name}
                    </div>
                    <div className="text-[11px] text-[var(--tl-text-muted)] font-mono tabular-nums">
                      {(file.size / 1024).toFixed(1)} KB · {file.type || 'document'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="px-2.5 py-1 rounded border border-[var(--tl-border)] text-xs text-[var(--tl-critical)] hover:bg-[var(--tl-critical-soft)] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Upload className="w-5 h-5 text-[var(--tl-text-muted)] mx-auto" />
                <div className="text-xs text-[var(--tl-text-secondary)]">
                  Drag and drop an image, QR code, PDF, or .EML file (max 8 MB), or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[var(--tl-accent)] font-medium hover:underline"
                  >
                    browse files
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* External Threat Intel Consent */}
        <div className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-[var(--tl-accent)] shrink-0 mt-0.5" />
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                External Threat Intelligence Consent
              </div>
              <div className="text-[var(--tl-text-muted)] mt-0.5">
                {hasAnyExternalProvider
                  ? 'Allow TRUSTLENS to query configured intelligence providers for extracted URLs.'
                  : 'External threat-intelligence APIs are unconfigured; deterministic parser + Gemini AI will run.'}
              </div>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={allowExternalIntel}
              disabled={!hasAnyExternalProvider}
              onChange={(e) => setAllowExternalIntel(e.target.checked)}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
            <span className={!hasAnyExternalProvider ? 'text-[var(--tl-text-muted)]' : 'text-[var(--tl-text)]'}>
              Query external providers
            </span>
          </label>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3.5 text-xs text-[var(--tl-critical)] space-y-2">
            <div>{errorMsg}</div>
            <button
              type="button"
              onClick={onOpenSampleReport}
              className="px-3 py-1.5 rounded-md bg-[var(--tl-text)] text-[var(--tl-bg)] text-xs font-medium"
            >
              View Sample Investigation Report
            </button>
          </div>
        )}

        {geminiMissing && (
          <GeminiSetupNotice
            message="Live AI analysis requires GEMINI_API_KEY."
            onViewSample={onOpenSampleReport}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setContent('');
              setFile(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
              setErrorMsg(null);
              setGeminiMissing(false);
            }}
            className="px-3.5 py-2 rounded-md border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface)] hover:text-[var(--tl-text)]"
          >
            Clear Input
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={handleAnalyze}
            className="px-5 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            <span>{scanning ? 'Analysing...' : 'Analyse Now'}</span>
          </button>
        </div>
      </div>

      {scanning && (
        <ScanProgressSequence
          activeStage={activeStage}
          externalProvidersEnabled={allowExternalIntel && hasAnyExternalProvider}
        />
      )}
    </div>
  );
}
