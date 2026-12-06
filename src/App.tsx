import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  AppRoute,
  PrivacySettings,
  ProviderHealthStatus,
  ScanCategory,
  ScanReport,
} from './types/trustlens';
import {
  clearScanHistory,
  deleteScanReport,
  loadPrivacySettings,
  loadScanHistory,
  loadTheme,
  savePrivacySettings,
  saveScanReport,
  saveTheme,
} from './utils/storage';
import { fetchProviderHealth } from './utils/api';
import { SAMPLE_INVESTIGATION_REPORTS } from './data/scamCatalog';
import { SidebarShell } from './components/SidebarShell';
import { LandingPage } from './components/LandingPage';
import { OverviewPage } from './components/OverviewPage';
import { UniversalScannerPage } from './components/UniversalScannerPage';
import { ReportViewPage } from './components/ReportViewPage';
import { CopilotPage } from './components/CopilotPage';
import { WebsiteInspectorPage } from './components/WebsiteInspectorPage';
import { MessageAnalyzerPage } from './components/MessageAnalyzerPage';
import { EmailSecurityLabPage } from './components/EmailSecurityLabPage';
import { QrScannerPage } from './components/QrScannerPage';
import { IdentityCheckerPage } from './components/IdentityCheckerPage';
import { ThreatIntelPage } from './components/ThreatIntelPage';
import { ScanHistoryPage } from './components/ScanHistoryPage';
import { ScamAwarenessPage } from './components/ScamAwarenessPage';
import { EmergencyAssistancePage } from './components/EmergencyAssistancePage';
import { SettingsPrivacyPage } from './components/SettingsPrivacyPage';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'landing' ? 'landing' : 'overview';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [history, setHistory] = useState<ScanReport[]>(() => loadScanHistory());
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(() =>
    loadPrivacySettings()
  );
  const [health, setHealth] = useState<ProviderHealthStatus | null>(null);
  const [selectedReport, setSelectedReport] = useState<ScanReport | null>(null);
  const [prefillScan, setPrefillScan] = useState<{
    category: ScanCategory;
    content: string;
    file?: File | null;
  }>({ category: 'whatsapp', content: '', file: null });
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    fetchProviderHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleScanComplete = (report: ScanReport, originalSnippet: string) => {
    const updated = saveScanReport(report, privacySettings, originalSnippet);
    setHistory(updated);
    setSelectedReport(report);
    setActiveRoute('report');
    showToast('Investigation report generated and saved locally.');
  };

  const handleOpenReport = (report: ScanReport) => {
    setSelectedReport(report);
    setActiveRoute('report');
  };

  const handleOpenSampleReport = () => {
    setSelectedReport(SAMPLE_INVESTIGATION_REPORTS[0]);
    setActiveRoute('report');
  };

  const handleQuickScan = (
    category: ScanCategory,
    content: string,
    file?: File | null
  ) => {
    setPrefillScan({ category, content, file: file ?? null });
    setActiveRoute('scanner');
  };

  const handleUpdateSettings = (next: PrivacySettings) => {
    setPrivacySettings(next);
    savePrivacySettings(next);
    showToast('Privacy settings updated.');
  };

  const handleDeleteReport = (id: string) => {
    const updated = deleteScanReport(id);
    setHistory(updated);
    showToast('Report removed from local history.');
  };

  const handleClearAllHistory = () => {
    const updated = clearScanHistory();
    setHistory(updated);
    showToast('All local scan history cleared.');
  };

  if (activeRoute === 'landing') {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onEnterWorkspace={(route = 'overview') => setActiveRoute(route)}
        onOpenSampleReport={handleOpenSampleReport}
      />
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return (
          <OverviewPage
            history={history}
            onNavigate={setActiveRoute}
            onQuickScan={handleQuickScan}
            onOpenReport={handleOpenReport}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'scanner':
        return (
          <UniversalScannerPage
            initialCategory={prefillScan.category}
            initialContent={prefillScan.content}
            initialFile={prefillScan.file ?? null}
            privacySettings={privacySettings}
            health={health}
            onScanComplete={handleScanComplete}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'report':
        return (
          <ReportViewPage
            report={selectedReport || SAMPLE_INVESTIGATION_REPORTS[0]}
            onStartNewScan={() => {
              setPrefillScan({ category: 'whatsapp', content: '', file: null });
              setActiveRoute('scanner');
            }}
            onNavigate={setActiveRoute}
          />
        );
      case 'copilot':
        return (
          <CopilotPage
            defaultLanguage={privacySettings.preferredLanguage}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'website':
        return (
          <WebsiteInspectorPage
            history={history}
            privacySettings={privacySettings}
            health={health}
            onReportGenerated={handleScanComplete}
            onOpenReport={handleOpenReport}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'messages':
        return (
          <MessageAnalyzerPage
            privacySettings={privacySettings}
            health={health}
            onScanComplete={handleScanComplete}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'email':
        return (
          <EmailSecurityLabPage
            privacySettings={privacySettings}
            onScanComplete={handleScanComplete}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'qr':
        return (
          <QrScannerPage
            privacySettings={privacySettings}
            onScanComplete={handleScanComplete}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'identity':
        return (
          <IdentityCheckerPage
            onScanComplete={handleScanComplete}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'intel':
        return <ThreatIntelPage health={health} />;
      case 'history':
        return (
          <ScanHistoryPage
            history={history}
            onOpenReport={handleOpenReport}
            onDeleteReport={handleDeleteReport}
            onClearAll={handleClearAllHistory}
            onNavigate={setActiveRoute}
            onOpenSampleReport={handleOpenSampleReport}
          />
        );
      case 'awareness':
        return <ScamAwarenessPage />;
      case 'emergency':
        return <EmergencyAssistancePage />;
      case 'settings':
        return (
          <SettingsPrivacyPage
            settings={privacySettings}
            onUpdateSettings={handleUpdateSettings}
            health={health}
            historyCount={history.length}
            onClearHistory={handleClearAllHistory}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SidebarShell
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      health={health}
      history={history}
      onOpenReport={handleOpenReport}
      onOpenSampleReport={handleOpenSampleReport}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeRoute + (selectedReport?.id ?? '')}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-md border border-[var(--tl-border-strong)] bg-[var(--tl-bg-secondary)] text-[var(--tl-text)] text-xs font-medium shadow-xl"
        >
          {toast}
        </div>
      )}
    </SidebarShell>
  );
}
