import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  Mail,
  MessageSquareWarning,
  Moon,
  Phone,
  QrCode,
  Radar,
  ScanSearch,
  Search,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppRoute, ScanReport } from '../types/trustlens';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onToggleTheme,
  theme,
  history,
  onOpenReport,
  onOpenSampleReport,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  onToggleTheme: () => void;
  theme: 'dark' | 'light';
  history: ScanReport[];
  onOpenReport: (report: ScanReport) => void;
  onOpenSampleReport: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = [
      { id: 'nav-overview', group: 'Navigate', label: 'Security Overview', hint: 'Dashboard', icon: LayoutDashboard, onSelect: () => onNavigate('overview') },
      { id: 'nav-scanner', group: 'Navigate', label: 'New Scan', hint: 'Universal scanner', icon: ScanSearch, onSelect: () => onNavigate('scanner') },
      { id: 'nav-copilot', group: 'Navigate', label: 'AI Copilot', hint: 'Conversational assistant', icon: Bot, onSelect: () => onNavigate('copilot') },
      { id: 'nav-website', group: 'Navigate', label: 'Website Inspector', hint: 'URL & DNS forensics', icon: Globe, onSelect: () => onNavigate('website') },
      { id: 'nav-messages', group: 'Navigate', label: 'Message Analyzer', hint: 'SMS & WhatsApp', icon: MessageSquareWarning, onSelect: () => onNavigate('messages') },
      { id: 'nav-email', group: 'Navigate', label: 'Email Security', hint: 'SPF / DKIM / DMARC', icon: Mail, onSelect: () => onNavigate('email') },
      { id: 'nav-qr', group: 'Navigate', label: 'QR Scanner', hint: 'Image & camera', icon: QrCode, onSelect: () => onNavigate('qr') },
      { id: 'nav-identity', group: 'Navigate', label: 'Identity Checker', hint: 'Phone & UPI', icon: Phone, onSelect: () => onNavigate('identity') },
      { id: 'nav-intel', group: 'Navigate', label: 'Threat Intelligence', hint: 'Providers & patterns', icon: Radar, onSelect: () => onNavigate('intel') },
      { id: 'nav-history', group: 'Navigate', label: 'Scan History', hint: 'Local archive', icon: History, onSelect: () => onNavigate('history') },
      { id: 'nav-awareness', group: 'Navigate', label: 'Security Academy', hint: 'Guides & quiz', icon: BookOpen, onSelect: () => onNavigate('awareness') },
      { id: 'nav-emergency', group: 'Navigate', label: 'Emergency Assistance', hint: '1930 & cybercrime.gov.in', icon: AlertTriangle, onSelect: () => onNavigate('emergency') },
      { id: 'nav-settings', group: 'Navigate', label: 'Settings & Privacy Centre', hint: 'PII & vault', icon: Settings, onSelect: () => onNavigate('settings') },
      { id: 'nav-landing', group: 'Navigate', label: 'Product Landing Page', hint: 'Brand showcase', icon: Sparkles, onSelect: () => onNavigate('landing') },
    ];

    const actionItems: CommandItem[] = [
      {
        id: 'act-sample',
        group: 'Actions',
        label: 'Open Sample Investigation Report',
        hint: 'Demo',
        icon: FileText,
        onSelect: onOpenSampleReport,
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        hint: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        onSelect: onToggleTheme,
      },
    ];

    const historyItems: CommandItem[] = history.slice(0, 8).map((r) => ({
      id: `hist-${r.id}`,
      group: 'Recent Investigations',
      label: r.submissionLabel,
      hint: `${r.scam_category} · Risk ${r.risk_score}`,
      icon: FileText,
      onSelect: () => onOpenReport(r),
    }));

    const all = [...actionItems, ...navItems, ...historyItems];
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false) ||
        item.group.toLowerCase().includes(q)
    );
  }, [history, onNavigate, onOpenReport, onOpenSampleReport, onToggleTheme, query, theme]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].onSelect();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-xl rounded-xl border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-2xl overflow-hidden"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--tl-border)]">
          <Search className="w-4 h-4 text-[var(--tl-text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a tool, action, or past scan..."
            aria-label="Command palette search"
            className="flex-1 bg-transparent text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded border border-[var(--tl-border)] text-[10px] font-mono text-[var(--tl-text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--tl-text-muted)]">
              No matching commands or investigations.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left text-[13px] transition-colors ${
                    active
                      ? 'bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                      : 'text-[var(--tl-text-secondary)] hover:bg-[var(--tl-surface)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-[var(--tl-text-muted)] shrink-0" />
                    <span className="truncate font-medium">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.hint && (
                      <span className="text-[11px] text-[var(--tl-text-muted)] font-mono">
                        {item.hint}
                      </span>
                    )}
                    {active && <ArrowRight className="w-3.5 h-3.5 text-[var(--tl-accent)]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--tl-border)] bg-[var(--tl-bg)] flex items-center justify-between text-[11px] text-[var(--tl-text-muted)]">
          <span>Use arrow keys to navigate, Enter to select</span>
          <span className="font-mono">TRUSTLENS AI</span>
        </div>
      </div>
    </div>
  );
}
