import { jsPDF } from 'jspdf';
import type { ScanReport } from '../types/trustlens';

export function formatReportSummaryText(report: ScanReport): string {
  const lines = [
    `TRUSTLENS AI — INVESTIGATION REPORT`,
    `Report ID: ${report.id}`,
    `Timestamp: ${new Date(report.createdAt).toLocaleString()}`,
    `Submission Type: ${report.submissionType.toUpperCase()}`,
    `Verdict: ${report.verdict.replace(/_/g, ' ').toUpperCase()}`,
    `Estimated Risk Score: ${report.risk_score}/100 (${report.risk_level.toUpperCase()})`,
    `Confidence: ${report.confidence.toUpperCase()}`,
    `Category: ${report.scam_category}`,
    ``,
    `EXECUTIVE SUMMARY:`,
    report.summary,
    ``,
    `ATTACKER OBJECTIVE:`,
    report.attacker_objective,
  ];

  if (report.red_flags.length > 0) {
    lines.push(``, `KEY RED FLAGS:`);
    for (const rf of report.red_flags) {
      lines.push(`- [${rf.severity.toUpperCase()}] ${rf.title}: ${rf.explanation}`);
    }
  }

  if (report.recommended_actions.length > 0) {
    lines.push(``, `RECOMMENDED ACTIONS:`);
    for (const act of report.recommended_actions) {
      lines.push(`- ${act}`);
    }
  }

  lines.push(
    ``,
    `NOTE: Risk score is an estimated risk index, not a statistical guarantee.`,
    `India Cyber Fraud Helpline: 1930 | Official Reporting: https://cybercrime.gov.in/`
  );

  return lines.join('\n');
}

export function exportReportAsJson(report: ScanReport): void {
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trustlens-report-${report.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportReportAsPdf(report: ScanReport): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > 780) {
      doc.addPage();
      y = 50;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('TRUSTLENS AI — Investigation Report', margin, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    `Report ID: ${report.id}  |  Scanned: ${new Date(report.createdAt).toLocaleString()}  |  Mode: ${report.analysis_type}`,
    margin,
    y
  );
  y += 22;

  doc.setTextColor(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `Verdict: ${report.verdict.replace(/_/g, ' ').toUpperCase()}   |   Risk Index: ${report.risk_score}/100 (${report.risk_level.toUpperCase()})`,
    margin,
    y
  );
  y += 20;

  const addSection = (title: string, bodyLines: string[]) => {
    if (bodyLines.length === 0) return;
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    for (const line of bodyLines) {
      const wrapped = doc.splitTextToSize(line, maxWidth) as string[];
      for (const w of wrapped) {
        ensureSpace(16);
        doc.text(w, margin, y);
        y += 14;
      }
      y += 4;
    }
    y += 8;
  };

  addSection('Executive Summary', [report.summary]);
  addSection('Detected Category & Potential Attacker Objective', [
    `Category: ${report.scam_category}`,
    `Potential Objective: ${report.attacker_objective}`,
  ]);

  addSection(
    'Identified Red Flags',
    report.red_flags.map(
      (rf) =>
        `• [${rf.severity.toUpperCase()}] ${rf.title} — Evidence: "${rf.evidence}" — ${rf.explanation}`
    )
  );

  const indicatorLines: string[] = [];
  if (report.indicators.urls.length) indicatorLines.push(`URLs: ${report.indicators.urls.join(', ')}`);
  if (report.indicators.domains.length) indicatorLines.push(`Domains: ${report.indicators.domains.join(', ')}`);
  if (report.indicators.upi_ids.length) indicatorLines.push(`UPI IDs: ${report.indicators.upi_ids.join(', ')}`);
  if (report.indicators.phone_numbers.length) indicatorLines.push(`Phones: ${report.indicators.phone_numbers.join(', ')}`);
  if (report.indicators.emails.length) indicatorLines.push(`Emails: ${report.indicators.emails.join(', ')}`);
  addSection('Extracted Indicators', indicatorLines);

  addSection(
    'Recommended Safe Actions',
    report.recommended_actions.map((a) => `• ${a}`)
  );

  addSection(
    'Things To Avoid',
    report.things_to_avoid.map((t) => `• ${t}`)
  );

  addSection('Disclaimer & Emergency Resources', [
    'Risk score is an estimated risk index, not a statistical probability of fraud.',
    'If you have experienced financial fraud in India, call 1930 or report at https://cybercrime.gov.in/.',
  ]);

  doc.save(`trustlens-report-${report.id}.pdf`);
}
