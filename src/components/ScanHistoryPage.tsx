import React, { useMemo, useState } from 'react';
import {
  Download,
  FileJson,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import type { AppRoute, RiskLevel, ScanReport } from '../types/trustlens';
import { VerdictLabel } from './RiskVisuals';
import { exportReportAsJson, exportReportAsPdf } from '../utils/reportExport';

export function ScanHistoryPage({
  history,
  onOpenReport,
  onDeleteReport,
  onClearAll,
  onNavigate,
  onOpenSampleReport,
}: {
  history: ScanReport[];
  onOpenReport: (report: ScanReport) => void;
  onDeleteReport: (id: string) => void;
  onClearAll: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenSampleReport: () => void;
}) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest_risk'>('newest');
  const [confirmClear, setConfirmClear] = useState(false);

  const uniqueTypes = useMemo(
    () => Array.from(new Set(history.map((h) => h.submissionType))),
    [history]
  );

  const filtered = useMemo(() => {
    return history
      .filter((item) => {
        if (riskFilter !== 'all' && item.risk_level !== riskFilter) return false;
        if (typeFilter !== 'all' && item.submissionType !== typeFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            item.submissionLabel.toLowerCase().includes(q) ||
            item.scam_category.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'highest_risk') return b.risk_score - a.risk_score;
        if (sortOrder === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [history, riskFilter, typeFilter, search, sortOrder]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--tl-text)]">
            Scan History
          </h1>
          <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
            Local investigation archive. Raw text snippets and attachments are excluded unless enabled in Settings.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 rounded-md bg-[var(--tl-critical)] text-white text-xs font-medium"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] text-xs"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3 py-1.5 rounded-md border border-[var(--tl-critical)]/30 text-[var(--tl-critical)] hover:bg-[var(--tl-critical-soft)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-3.5 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--tl-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search URL, domain, or category..."
            aria-label="Filter scan history"
            className="w-full pl-8 pr-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
          />
        </div>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value as 'all' | RiskLevel)}
          aria-label="Filter by risk level"
          className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)]"
        >
          <option value="all">All Risk Levels</option>
          <option value="critical">Critical Risk</option>
          <option value="high">High Risk</option>
          <option value="medium">Suspicious</option>
          <option value="low">Low Risk</option>
          <option value="unknown">Insufficient Evidence</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by scan type"
          className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)]"
        >
          <option value="all">All Scan Types</option>
          {uniqueTypes.map((t) => (
            <option key={t} value={t}>
              {t.replace('_', ' ').toUpperCase()}
            </option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) =>
            setSortOrder(e.target.value as 'newest' | 'oldest' | 'highest_risk')
          }
          aria-label="Sort scans"
          className="px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs text-[var(--tl-text)]"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="highest_risk">Sort: Highest Risk</option>
        </select>
      </div>

      {/* Results Table */}
      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <History className="w-7 h-7 text-[var(--tl-text-muted)] mx-auto" />
            <div className="text-sm font-medium text-[var(--tl-text)]">
              {history.length === 0
                ? 'Your investigation archive is empty.'
                : 'No scans match the selected filters.'}
            </div>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="px-3.5 py-1.5 rounded-md bg-[var(--tl-accent)] text-white text-xs font-medium"
              >
                Start New Scan
              </button>
              <button
                type="button"
                onClick={onOpenSampleReport}
                className="px-3.5 py-1.5 rounded-md border border-[var(--tl-border)] text-xs font-medium text-[var(--tl-text)]"
              >
                View Sample Report
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-muted)]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium">Submitted Content</th>
                  <th className="py-2.5 px-3 font-medium text-right">Risk</th>
                  <th className="py-2.5 px-3 font-medium">Verdict</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tl-border)]">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[var(--tl-surface)]/50 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono uppercase text-[11px] text-[var(--tl-text-muted)] whitespace-nowrap">
                      {item.submissionType.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-3 max-w-[260px]">
                      <div className="font-medium text-[var(--tl-text)] truncate">
                        {item.submissionLabel}
                      </div>
                      <div className="text-[11px] text-[var(--tl-text-muted)] truncate">
                        {item.scam_category}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[var(--tl-text)]">
                      {item.risk_score}
                    </td>
                    <td className="py-2.5 px-3">
                      <VerdictLabel verdict={item.verdict} riskLevel={item.risk_level} />
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[11px] text-[var(--tl-text-muted)] whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenReport(item)}
                          className="text-[var(--tl-accent)] font-medium hover:underline"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => exportReportAsJson(item)}
                          aria-label={`Export ${item.submissionLabel} as JSON`}
                          className="p-1 text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]"
                        >
                          <FileJson className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportReportAsPdf(item)}
                          aria-label={`Download ${item.submissionLabel} as PDF`}
                          className="p-1 text-[var(--tl-text-muted)] hover:text-[var(--tl-text)]"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReport(item.id)}
                          aria-label={`Delete ${item.submissionLabel}`}
                          className="p-1 text-[var(--tl-critical)] hover:opacity-80"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
