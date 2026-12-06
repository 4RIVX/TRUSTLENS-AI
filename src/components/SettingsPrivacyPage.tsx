import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Shield,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { PrivacySettings, ProviderHealthStatus } from '../types/trustlens';
import { TrustLensLogo, TrustLensSymbol } from './TrustLensLogo';

export function SettingsPrivacyPage({
  settings,
  onUpdateSettings,
  health,
  historyCount,
  onClearHistory,
  theme,
  onToggleTheme,
}: {
  settings: PrivacySettings;
  onUpdateSettings: (next: PrivacySettings) => void;
  health: ProviderHealthStatus | null;
  historyCount: number;
  onClearHistory: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
  const [clearedMsg, setClearedMsg] = useState(false);

  const toggle = (key: keyof PrivacySettings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[var(--tl-text)]">
          Settings &amp; Privacy Centre
        </h1>
        <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
          Control local vault retention, automatic PII redaction, external threat-intel consent, and appearance.
        </p>
      </div>

      {/* Privacy Controls */}
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3">
        <div className="flex items-center gap-2 font-medium text-sm text-[var(--tl-text)]">
          <Lock className="w-4 h-4 text-[var(--tl-accent)]" />
          <span>Privacy-First Scanning Controls</span>
        </div>

        <div className="divide-y divide-[var(--tl-border)] text-xs sm:text-[13px]">
          <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                Auto-redact detected PII (OTPs, Cards, Aadhaar) before analysis
              </div>
              <div className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                Masks sensitive patterns locally before submitting text to the backend.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoRedactPiiBeforeSend}
              onChange={() => toggle('autoRedactPiiBeforeSend')}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
          </label>

          <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                Save original text snippets in local scan history
              </div>
              <div className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                Off by default. Only structured indicators and verdicts are retained unless enabled.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.saveOriginalSnippetInHistory}
              onChange={() => toggle('saveOriginalSnippetInHistory')}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
          </label>

          <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                Default consent for external threat-intelligence lookups
              </div>
              <div className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                Allows extracted URLs to be queried against configured server adapters (private URLScan mode).
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.defaultExternalIntelConsent}
              onChange={() => toggle('defaultExternalIntelConsent')}
              className="rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
            />
          </label>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                Preferred Copilot Language
              </div>
              <div className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                Default response language for AI Security Copilot.
              </div>
            </div>
            <select
              value={settings.preferredLanguage}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredLanguage: e.target.value as 'en' | 'ta' | 'hi',
                })
              }
              className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)]"
            >
              <option value="en">English</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[var(--tl-text)]">
                Interface Theme
              </div>
              <div className="text-xs text-[var(--tl-text-muted)] mt-0.5">
                Switch between Precision Dark (#0B0D12) and Daylight Slate themes.
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)] text-xs font-medium text-[var(--tl-text)]"
            >
              Current: {theme === 'dark' ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>
      </section>

      {/* Server Provider Diagnostics (Read-Only) */}
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div className="flex items-center gap-2 font-medium text-sm text-[var(--tl-text)]">
          <Shield className="w-4 h-4 text-[var(--tl-accent)]" />
          <span>Server Engine &amp; Provider Configuration</span>
        </div>
        <p className="text-xs text-[var(--tl-text-muted)]">
          Credentials are managed server-side via environment secrets and are never exposed to the browser.
        </p>

        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          {[
            {
              label: `Gemini AI Engine (${health?.geminiModel || 'gemini-4-hydrogen'})`,
              ok: Boolean(health?.geminiConfigured),
            },
            { label: 'Google Web Risk API', ok: Boolean(health?.providers.googleWebRisk) },
            { label: 'URLScan.io API (Private Mode)', ok: Boolean(health?.providers.urlscan) },
            { label: 'PhishTank API', ok: Boolean(health?.providers.phishtank) },
            { label: 'VirusTotal API', ok: Boolean(health?.providers.virustotal) },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]"
            >
              <span className="font-medium text-[var(--tl-text)]">
                {item.label}
              </span>
              {item.ok ? (
                <span className="inline-flex items-center gap-1 text-[var(--tl-success)] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[var(--tl-text-muted)]">
                  <XCircle className="w-3.5 h-3.5" /> Unconfigured
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Brand Identity & Logo System Showcase */}
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
        <div className="flex items-center gap-2 font-medium text-sm text-[var(--tl-text)]">
          <Sparkles className="w-4 h-4 text-[var(--tl-accent)]" />
          <span>TRUSTLENS AI Brand Identity &amp; SVG Logo Suite</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-md border border-[#262D3A] bg-[#0B0D12] flex flex-col justify-between gap-3">
            <span className="text-[10.5px] font-mono text-[#687386]">
              DARK PRIMARY HORIZONTAL
            </span>
            <TrustLensLogo variant="dark" size={26} showTagline />
          </div>
          <div className="p-4 rounded-md border border-[#E0E4EE] bg-[#FFFFFF] flex flex-col justify-between gap-3">
            <span className="text-[10.5px] font-mono text-[#717D93]">
              LIGHT BACKGROUND
            </span>
            <TrustLensLogo variant="light" size={26} showTagline />
          </div>
          <div className="p-4 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] flex flex-col justify-between gap-3">
            <span className="text-[10.5px] font-mono text-[var(--tl-text-muted)]">
              SYMBOL &amp; MONOCHROME
            </span>
            <div className="flex items-center gap-5">
              <TrustLensSymbol variant="dark" size={28} />
              <div className="text-[var(--tl-text)]">
                <TrustLensLogo variant="monochrome" size={24} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Local Data Wipe */}
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-[var(--tl-text)]">
            Local Scan Vault ({historyCount} records)
          </div>
          <p className="text-xs text-[var(--tl-text-muted)] mt-0.5">
            Delete all locally stored investigation reports from this browser immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onClearHistory();
            setClearedMsg(true);
            window.setTimeout(() => setClearedMsg(false), 2500);
          }}
          className="px-3.5 py-2 rounded-md border border-[var(--tl-critical)]/30 text-[var(--tl-critical)] hover:bg-[var(--tl-critical-soft)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{clearedMsg ? 'Vault Cleared' : 'Delete All Local History'}</span>
        </button>
      </section>
    </div>
  );
}
