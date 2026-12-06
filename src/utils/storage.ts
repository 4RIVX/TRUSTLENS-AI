import type { PrivacySettings, ScanReport } from '../types/trustlens';

const HISTORY_KEY = 'trustlens_scan_history_v1';
const SETTINGS_KEY = 'trustlens_privacy_settings_v1';
const AWARENESS_KEY = 'trustlens_awareness_progress_v1';
const THEME_KEY = 'trustlens_theme_v1';

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  saveOriginalSnippetInHistory: false,
  autoRedactPiiBeforeSend: true,
  requireConsentForExternalIntel: true,
  defaultExternalIntelConsent: false,
  preferredLanguage: 'en',
};

export function loadScanHistory(): ScanReport[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScanReport(
  report: ScanReport,
  settings: PrivacySettings,
  originalSnippet?: string
): ScanReport[] {
  const existing = loadScanHistory();
  const sanitized: ScanReport = {
    ...report,
    savedSnippet:
      settings.saveOriginalSnippetInHistory && originalSnippet
        ? originalSnippet.slice(0, 600)
        : undefined,
  };
  const updated = [sanitized, ...existing.filter((r) => r.id !== sanitized.id)].slice(
    0,
    100
  );
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota error
  }
  return updated;
}

export function deleteScanReport(id: string): ScanReport[] {
  const updated = loadScanHistory().filter((r) => r.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function clearScanHistory(): ScanReport[] {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function loadPrivacySettings(): PrivacySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_PRIVACY_SETTINGS;
    return { ...DEFAULT_PRIVACY_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PRIVACY_SETTINGS;
  }
}

export function savePrivacySettings(settings: PrivacySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export interface AwarenessProgress {
  completedModuleIds: string[];
  quizAnswers: Record<string, { selected: string; correct: boolean }>;
  checkedHabits: string[];
}

export function loadAwarenessProgress(): AwarenessProgress {
  try {
    const raw = localStorage.getItem(AWARENESS_KEY);
    if (!raw) {
      return { completedModuleIds: [], quizAnswers: {}, checkedHabits: [] };
    }
    return {
      completedModuleIds: [],
      quizAnswers: {},
      checkedHabits: [],
      ...JSON.parse(raw),
    };
  } catch {
    return { completedModuleIds: [], quizAnswers: {}, checkedHabits: [] };
  }
}

export function saveAwarenessProgress(progress: AwarenessProgress): void {
  try {
    localStorage.setItem(AWARENESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
