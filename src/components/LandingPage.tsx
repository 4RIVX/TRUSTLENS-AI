import React from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  EyeOff,
  FileSearch,
  Globe,
  Lock,
  Mail,
  MessageSquareWarning,
  Moon,
  QrCode,
  ScanSearch,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { AppRoute } from '../types/trustlens';
import { TrustLensLogo, TrustLensSymbol } from './TrustLensLogo';

interface LandingPageProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onEnterWorkspace: (route?: AppRoute) => void;
  onOpenSampleReport: () => void;
}

export function LandingPage({
  theme,
  onToggleTheme,
  onEnterWorkspace,
  onOpenSampleReport,
}: LandingPageProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[var(--tl-bg)] text-[var(--tl-text)]">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--tl-border)] bg-[var(--tl-bg)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="focus:outline-none"
          >
            <TrustLensLogo
              variant={theme === 'light' ? 'light' : 'dark'}
              size={26}
            />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--tl-text-secondary)]">
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[var(--tl-text)] transition-colors"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className="hover:text-[var(--tl-text)] transition-colors"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('privacy')}
              className="hover:text-[var(--tl-text)] transition-colors"
            >
              Privacy &amp; Security
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="p-1.5 rounded-md border border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--tl-accent)]">
              <TrustLensSymbol size={16} />
              <span>PERSONAL CYBER DEFENSE · DIGITAL SCAM INTELLIGENCE</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--tl-text)] leading-[1.08] [text-wrap:balance]">
              See Through the Deception.
            </h1>

            <p className="text-base text-[var(--tl-text-secondary)] leading-relaxed max-w-xl">
              Advanced AI-powered scam intelligence that helps you identify digital threats before they become your problem. Inspect suspicious URLs, messages, email headers, QR codes, and payment requests in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onEnterWorkspace('overview')}
                className="px-5 py-2.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <span>Start Protecting Yourself</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('capabilities')}
                className="px-5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-[var(--tl-text)] text-sm font-medium transition-colors"
              >
                Explore Capabilities
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--tl-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)]" />
                Client-side PII redaction
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)]" />
                Isolated URL &amp; DNS checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)]" />
                Local-first privacy vault
              </span>
            </div>
          </div>

          {/* Authentic Product Interface Preview (No stock photos) */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-2xl overflow-hidden">
              {/* Mock Window Bar */}
              <div className="px-4 py-2.5 border-b border-[var(--tl-border)] bg-[var(--tl-bg)] flex items-center justify-between text-[11px] font-mono text-[var(--tl-text-muted)]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--tl-border-strong)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--tl-border-strong)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--tl-border-strong)]" />
                  <span className="ml-2">Investigation Report · TL-9482</span>
                </div>
                <span className="text-[var(--tl-critical)] font-semibold">
                  LIKELY SCAM · 92 / 100
                </span>
              </div>

              <div className="p-5 space-y-4">
                {/* Submitted Indicator */}
                <div className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3 font-mono text-[11.5px] text-[var(--tl-text-secondary)]">
                  <div className="text-[10px] uppercase text-[var(--tl-text-muted)] mb-1">
                    Inspected Submission
                  </div>
                  <div className="text-[var(--tl-text)]">
                    <span className="break-all">https://hdfc-kyc-verify.xyz/login</span>
                    {' · '}
                    <span>&ldquo;Account blocked in 2 hrs unless PAN KYC updated&rdquo;</span>
                  </div>
                </div>

                {/* Precision Breakdown Preview */}
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
                    <div className="text-[10.5px] text-[var(--tl-text-muted)]">
                      Risk Index
                    </div>
                    <div className="mt-1 text-xl font-semibold font-mono text-[var(--tl-critical)] tabular-nums">
                      92<span className="text-xs text-[var(--tl-text-muted)]">/100</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
                    <div className="text-[10.5px] text-[var(--tl-text-muted)]">
                      Domain Signal
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--tl-warning)]">
                      Lookalike TLD (.xyz)
                    </div>
                  </div>
                  <div className="p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
                    <div className="text-[10.5px] text-[var(--tl-text-muted)]">
                      Tactic
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--tl-text)]">
                      False Urgency
                    </div>
                  </div>
                </div>

                {/* Red Flags Preview */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-3 p-2.5 rounded-md border border-[var(--tl-critical)]/25 bg-[var(--tl-critical-soft)]">
                    <div>
                      <div className="font-medium text-[var(--tl-text)]">
                        Impersonation of Official Banking Domain
                      </div>
                      <div className="text-[11px] text-[var(--tl-text-secondary)] mt-0.5">
                        Legitimate HDFC services never use .xyz domains for PAN verification.
                      </div>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-[var(--tl-critical)] shrink-0">
                      CRITICAL
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between">
                  <span className="text-[11px] text-[var(--tl-text-muted)]">
                    Exportable as PDF or JSON · Local Vault
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSampleReport}
                    className="text-xs font-medium text-[var(--tl-accent)] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Inspect Full Sample Report</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] py-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--tl-text)]">
              Structured Investigation Pipeline
            </h2>
            <p className="mt-2 text-sm text-[var(--tl-text-secondary)]">
              Every submission passes through deterministic parsing, infrastructure inspection, and AI reasoning without executing suspicious links in your browser.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Submit & Redact',
                desc: 'Paste a suspicious message, URL, raw email, or upload a screenshot/QR image. Sensitive OTPs or card digits are flagged for one-click local redaction.',
              },
              {
                step: '02',
                title: 'Multi-Layer Forensics',
                desc: 'Combines deterministic rule matching, DNS/TLS inspection, SPF/DKIM/DMARC header checks, and Gemini multimodal threat analysis.',
              },
              {
                step: '03',
                title: 'Act With Clarity',
                desc: 'Receive an explainable verdict, extracted evidence, attacker objective, verification checklist, and one-click PDF/JSON export.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg)] p-5 space-y-2.5"
              >
                <div className="text-xs font-mono font-semibold text-[var(--tl-accent)]">
                  STEP {item.step}
                </div>
                <h3 className="text-sm font-semibold text-[var(--tl-text)]">
                  {item.title}
                </h3>
                <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section
        id="capabilities"
        className="border-t border-[var(--tl-border)] py-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--tl-text)]">
              Dedicated Forensic Labs
            </h2>
            <p className="mt-2 text-sm text-[var(--tl-text-secondary)]">
              Specialized tools engineered for everyday threats—from UPI QR lures and spoofed banking emails to WhatsApp social engineering.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Globe,
                title: 'Website & Domain Inspector',
                desc: 'Lexical lookalike detection, punycode flagging, DNS SPF/DMARC lookup, and TLS inspection in an isolated pipeline.',
                route: 'website' as AppRoute,
              },
              {
                icon: MessageSquareWarning,
                title: 'Message & Social Analyzer',
                desc: 'Real-time extraction of urgency tactics, fake KYC alerts, digital arrest coercion, and Telegram job scams.',
                route: 'messages' as AppRoute,
              },
              {
                icon: Mail,
                title: 'Email Security Lab',
                desc: 'Parses SPF, DKIM, and DMARC headers plus Reply-To and Return-Path domain mismatches from .EML files.',
                route: 'email' as AppRoute,
              },
              {
                icon: QrCode,
                title: 'QR & UPI Pre-Inspector',
                desc: 'Decodes QR images or camera feeds safely to expose hidden payment URIs and collect lures before opening any app.',
                route: 'qr' as AppRoute,
              },
              {
                icon: FileSearch,
                title: 'Screenshot & PDF Forensics',
                desc: 'Inspect suspicious advertisements, fake courier receipts, and PDF notices via multimodal AI.',
                route: 'scanner' as AppRoute,
              },
              {
                icon: Bot,
                title: 'Multilingual AI Copilot',
                desc: 'Interactive scam defense guidance in English, Tamil, and Hindi with strict prompt-injection isolation.',
                route: 'copilot' as AppRoute,
              },
            ].map((cap) => {
              const Icon = cap.icon;
              return (
                <button
                  key={cap.title}
                  type="button"
                  onClick={() => onEnterWorkspace(cap.route)}
                  className="text-left rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:border-[var(--tl-border-strong)] hover:bg-[var(--tl-surface)]/40 p-5 space-y-2.5 transition-colors"
                >
                  <div className="w-8 h-8 rounded-md border border-[var(--tl-border)] bg-[var(--tl-accent-soft)] text-[var(--tl-accent)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--tl-text)]">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
                    {cap.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy & Security Section */}
      <section
        id="privacy"
        className="border-t border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] py-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Lock className="w-5 h-5 text-[var(--tl-accent)]" />
            <h3 className="text-sm font-semibold text-[var(--tl-text)]">
              Local-First Vault
            </h3>
            <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
              Your investigation archive stays inside your browser. Original text snippets are omitted by default unless you opt in.
            </p>
          </div>
          <div className="space-y-2">
            <EyeOff className="w-5 h-5 text-[var(--tl-accent)]" />
            <h3 className="text-sm font-semibold text-[var(--tl-text)]">
              Automatic PII Redaction
            </h3>
            <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
              Detects OTPs, card numbers, and Aadhaar identifiers locally so sensitive digits can be masked before analysis.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-[var(--tl-accent)]" />
            <h3 className="text-sm font-semibold text-[var(--tl-text)]">
              Honest Verification Limits
            </h3>
            <p className="text-xs text-[var(--tl-text-secondary)] leading-relaxed">
              Every report states what was verified and what was not—never fabricating verdicts when credentials or evidence are missing.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <section className="border-t border-[var(--tl-border)] py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--tl-text)]">
            Verify before you trust.
          </h2>
          <p className="text-sm text-[var(--tl-text-secondary)]">
            Enter the TRUSTLENS AI Security Workspace to run a scan or explore your forensic toolkit.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onEnterWorkspace('scanner')}
              className="px-5 py-2.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <ScanSearch className="w-4 h-4" />
              <span>Launch New Scan</span>
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="px-5 py-2.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)] text-sm font-medium"
            >
              Go to Security Overview
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--tl-border)] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--tl-text-muted)]">
          <TrustLensLogo
            variant={theme === 'light' ? 'light' : 'dark'}
            size={20}
            showTagline
          />
          <div>
            India Cyber Fraud Helpline: <span className="font-mono text-[var(--tl-text)]">1930</span> · cybercrime.gov.in
          </div>
        </div>
      </footer>
    </div>
  );
}
