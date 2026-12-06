import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronRight,
  Globe,
  HelpCircle,
  History,
  LayoutDashboard,
  Mail,
  Menu,
  MessageSquareWarning,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  QrCode,
  Radar,
  ScanSearch,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  ProviderHealthStatus,
  ScanReport,
} from '../types/trustlens';
import { TrustLensLogo } from './TrustLensLogo';
import { CommandPalette } from './CommandPalette';

interface NavSection {
  label?: string;
  items: Array<{
    id: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'scanner', label: 'New Scan', icon: ScanSearch },
      { id: 'copilot', label: 'AI Copilot', icon: Bot },
    ],
  },
  {
    label: 'Forensics',
    items: [
      { id: 'website', label: 'Website Inspector', icon: Globe },
      { id: 'messages', label: 'Message Analyzer', icon: MessageSquareWarning },
      { id: 'email', label: 'Email Security', icon: Mail },
      { id: 'qr', label: 'QR Scanner', icon: QrCode },
      { id: 'identity', label: 'Identity Checker', icon: Phone },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'intel', label: 'Threat Intelligence', icon: Radar },
      { id: 'history', label: 'Scan History', icon: History },
      { id: 'awareness', label: 'Security Academy', icon: BookOpen },
      { id: 'emergency', label: 'Emergency Assistance', icon: AlertTriangle },
    ],
  },
];

const ROUTE_BREADCRUMBS: Record<AppRoute, string> = {
  landing: 'Product Overview',
  overview: 'Security Overview',
  scanner: 'New Scan',
  copilot: 'AI Copilot',
  website: 'Website Inspector',
  messages: 'Message Analyzer',
  email: 'Email Security Lab',
  qr: 'QR Scanner',
  identity: 'Identity Checker',
  intel: 'Threat Intelligence',
  history: 'Scan History',
  awareness: 'Security Academy',
  emergency: 'Emergency Assistance',
  settings: 'Settings & Privacy Centre',
  report: 'Investigation Report',
};

interface SidebarShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  health: ProviderHealthStatus | null;
  history: ScanReport[];
  onOpenReport: (report: ScanReport) => void;
  onOpenSampleReport: () => void;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  children: React.ReactNode;
}

export function SidebarShell({
  activeRoute,
  onNavigate,
  theme,
  onToggleTheme,
  health,
  history,
  onOpenReport,
  onOpenSampleReport,
  globalSearch,
  onGlobalSearchChange,
  children,
}: SidebarShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const highRiskAlerts = history.filter(
    (r) => r.risk_level === 'high' || r.risk_level === 'critical'
  );

  const searchMatches = globalSearch.trim()
    ? history.filter(
        (r) =>
          r.submissionLabel.toLowerCase().includes(globalSearch.toLowerCase()) ||
          r.scam_category.toLowerCase().includes(globalSearch.toLowerCase()) ||
          r.summary.toLowerCase().includes(globalSearch.toLowerCase())
      )
    : [];

  const renderSidebarInner = (isMobile = false) => {
    const compact = collapsed && !isMobile;
    return (
      <div className="flex flex-col h-full">
        {/* Brand Row */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[var(--tl-border)] shrink-0">
          <button
            type="button"
            onClick={() => {
              onNavigate('overview');
              if (isMobile) setMobileOpen(false);
            }}
            aria-label="TRUSTLENS AI Overview"
            className="flex items-center min-w-0 focus:outline-none"
          >
            <TrustLensLogo
              variant={compact ? 'symbol' : theme === 'light' ? 'light' : 'dark'}
              size={24}
            />
          </button>

          {!isMobile ? (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-[var(--tl-text-muted)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)] transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
          aria-label="Main navigation"
        >
          {SIDEBAR_SECTIONS.map((section, idx) => (
            <div key={idx}>
              {section.label && !compact && (
                <div className="px-2.5 mb-1 text-[11px] font-medium text-[var(--tl-text-muted)]">
                  {section.label}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        if (isMobile) setMobileOpen(false);
                      }}
                      title={compact ? item.label : undefined}
                      className={`group relative w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--tl-surface)] text-[var(--tl-text)]'
                          : 'text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]/60'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--tl-accent)]"
                        />
                      )}
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          active
                            ? 'text-[var(--tl-accent)]'
                            : 'text-[var(--tl-text-muted)] group-hover:text-[var(--tl-text-secondary)]'
                        }`}
                      />
                      {!compact && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Anchor: Settings, Help, User Profile */}
        <div className="px-2.5 py-2.5 border-t border-[var(--tl-border)] space-y-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              if (isMobile) setMobileOpen(false);
            }}
            title={compact ? 'Settings' : undefined}
            className={`relative w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
              activeRoute === 'settings'
                ? 'bg-[var(--tl-surface)] text-[var(--tl-text)]'
                : 'text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]/60'
            }`}
          >
            {activeRoute === 'settings' && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--tl-accent)]"
              />
            )}
            <Settings
              className={`w-4 h-4 shrink-0 ${
                activeRoute === 'settings'
                  ? 'text-[var(--tl-accent)]'
                  : 'text-[var(--tl-text-muted)]'
              }`}
            />
            {!compact && <span>Settings</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setHelpOpen(true);
              if (isMobile) setMobileOpen(false);
            }}
            title={compact ? 'Help' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]/60 transition-colors whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-[var(--tl-text-muted)]" />
            {!compact && <span>Help</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              if (isMobile) setMobileOpen(false);
            }}
            className="mt-2 w-full flex items-center gap-2.5 px-2 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)] transition-colors text-left"
          >
            <div className="w-6 h-6 rounded-full bg-[var(--tl-accent-soft)] text-[var(--tl-accent)] flex items-center justify-center text-[11px] font-semibold shrink-0">
              PG
            </div>
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium text-[var(--tl-text)] truncate">
                  Personal Guardian
                </div>
                <div className="text-[10.5px] text-[var(--tl-text-muted)] truncate">
                  {health?.geminiConfigured ? 'AI Engine Ready' : 'Setup Needed'}
                </div>
              </div>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[var(--tl-bg)] text-[var(--tl-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] transition-[width] duration-200 shrink-0 h-screen sticky top-0 ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[82vw] bg-[var(--tl-bg-secondary)] border-r border-[var(--tl-border)] z-10 h-full">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-7 border-b border-[var(--tl-border)] bg-[var(--tl-bg)]/90 backdrop-blur-md flex items-center justify-between gap-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-md border border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[13px] min-w-0"
            >
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="text-[var(--tl-text-muted)] hover:text-[var(--tl-text)] font-medium transition-colors hidden sm:inline"
              >
                TRUSTLENS
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--tl-text-muted)] hidden sm:inline shrink-0" />
              <span className="font-medium text-[var(--tl-text)] truncate">
                {ROUTE_BREADCRUMBS[activeRoute]}
              </span>
            </nav>
          </div>

          {/* Right Controls: Search + Cmd+K, Notifications, Theme, User Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-[var(--tl-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  onGlobalSearchChange(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search archive..."
                aria-label="Search scan archive"
                className="w-48 lg:w-60 pl-8 pr-12 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-[12px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)] transition-colors"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border border-[var(--tl-border)] bg-[var(--tl-surface)] text-[10px] font-mono text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]"
              >
                ⌘K
              </button>

              {searchOpen && globalSearch.trim().length > 0 && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-xl p-1.5 z-50">
                  <div className="flex items-center justify-between px-2 py-1 text-[11px] text-[var(--tl-text-muted)]">
                    <span>Archive ({searchMatches.length})</span>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      className="hover:text-[var(--tl-text)]"
                    >
                      Close
                    </button>
                  </div>
                  {searchMatches.length === 0 ? (
                    <div className="px-2 py-3 text-xs text-[var(--tl-text-muted)]">
                      No matching records found.
                    </div>
                  ) : (
                    <div className="max-h-60 overflow-y-auto divide-y divide-[var(--tl-border)]">
                      {searchMatches.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onOpenReport(item);
                            setSearchOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-2 hover:bg-[var(--tl-surface)] rounded-md text-xs"
                        >
                          <div className="font-medium text-[var(--tl-text)] truncate">
                            {item.submissionLabel}
                          </div>
                          <div className="text-[11px] text-[var(--tl-text-muted)] mt-0.5">
                            {item.scam_category} · Risk {item.risk_score}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="md:hidden px-2 py-1.5 rounded-md border border-[var(--tl-border)] text-[11px] font-mono text-[var(--tl-text-secondary)]"
            >
              ⌘K
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="View threat notifications"
                className="relative p-1.5 rounded-md border border-[var(--tl-border)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {highRiskAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--tl-critical)] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {highRiskAlerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-xl p-2.5 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--tl-border)] text-xs font-medium">
                    <span>High-Risk Alerts</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]"
                    >
                      Close
                    </button>
                  </div>
                  {highRiskAlerts.length === 0 ? (
                    <p className="py-4 text-xs text-[var(--tl-text-muted)]">
                      No high-risk or critical discoveries recorded in your local archive.
                    </p>
                  ) : (
                    <div className="mt-1.5 space-y-1 max-h-60 overflow-y-auto">
                      {highRiskAlerts.slice(0, 5).map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            onOpenReport(alert);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left p-2 rounded-md hover:bg-[var(--tl-surface)] text-xs"
                        >
                          <div className="font-medium text-[var(--tl-critical)] truncate">
                            {alert.scam_category}
                          </div>
                          <div className="text-[var(--tl-text-secondary)] truncate mt-0.5">
                            {alert.submissionLabel}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme Switcher */}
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

            {/* User Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Open user menu"
                className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-md border border-[var(--tl-border)] hover:bg-[var(--tl-surface)] transition-colors text-xs"
              >
                <span className="w-5 h-5 rounded bg-[var(--tl-accent-soft)] text-[var(--tl-accent)] flex items-center justify-center font-semibold text-[10px]">
                  PG
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--tl-text-muted)]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-lg border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-xl p-1.5 z-50 text-xs">
                  <div className="px-2.5 py-2 border-b border-[var(--tl-border)]">
                    <div className="font-medium text-[var(--tl-text)]">
                      Personal Guardian
                    </div>
                    <div className="text-[11px] text-[var(--tl-text-muted)]">
                      Local Vault · {health?.geminiModel || 'gemini-4-hydrogen'}
                    </div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('landing');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Product Landing Page</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('settings');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Privacy Centre &amp; Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSampleReport();
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)]"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>View Sample Report</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={onNavigate}
        onToggleTheme={onToggleTheme}
        theme={theme}
        history={history}
        onOpenReport={onOpenReport}
        onOpenSampleReport={onOpenSampleReport}
      />

      {/* Help & Shortcuts Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="TRUSTLENS AI Help"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setHelpOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-lg border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <TrustLensLogo variant={theme === 'light' ? 'light' : 'dark'} size={22} />
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help dialog"
                className="p-1 rounded hover:bg-[var(--tl-surface)] text-[var(--tl-text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-[var(--tl-text-secondary)] leading-relaxed">
              <p>
                <strong>Command Palette:</strong> Press <kbd className="px-1.5 py-0.5 rounded border border-[var(--tl-border)] bg-[var(--tl-surface)] font-mono">Ctrl/Cmd + K</kbd> anywhere to jump between forensic labs, past reports, and actions.
              </p>
              <p>
                <strong>Privacy Guarantee:</strong> Submitted content is analyzed cleanly without saving raw snippets or files unless enabled in Settings.
              </p>
              <p>
                <strong>Emergency India Helpline:</strong> Call <span className="font-mono font-semibold text-[var(--tl-text)]">1930</span> or visit <span className="font-mono">cybercrime.gov.in</span> immediately if financial loss occurred.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--tl-border)]">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  onNavigate('landing');
                }}
                className="text-xs font-medium text-[var(--tl-accent)] hover:underline"
              >
                View Public Landing Page
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-3 py-1.5 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] text-white text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
