/** Site-level PDF report. Loaded on demand so jsPDF stays out of the initial bundle. */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { clean, drawRing, hexToRgb, loadLogo } from '../../site/lib/report-pdf';
import { SEVERITY_META, scoreColor } from '../../site/lib/score';
import { SEVERITY_ORDER, SITE_SCORE_METHOD, summariseScan } from '../data/analyse';
import { STANDARD_LABEL } from '../data/rules';
import type { SiteScan } from '../data/types';
import { executiveSummary, topFixes } from './report-content';

type RGB = [number, number, number];
const NAVY: RGB = [7, 19, 48];
const BLUE: RGB = [37, 99, 255];
const INK: RGB = [10, 22, 52];
const MUTED: RGB = [88, 102, 132];
const HAIR: RGB = [226, 231, 240];
const VIOLET: RGB = [91, 75, 219];

export async function buildSiteReport(scan: SiteScan, logo: string | null = null): Promise<jsPDF> {
  const s = summariseScan(scan);
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const sample = scan.source === 'sample';
  const date = new Date(scan.startedAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
  doc.setProperties({ title: `Accessibility report — ${scan.host}`, subject: `${STANDARD_LABEL[scan.config.standard]} automated accessibility report`, author: 'AccessIQ', creator: 'AccessIQ' });

  // Cover band
  doc.setFillColor(...NAVY).rect(0, 0, W, 220, 'F');
  doc.setFillColor(...BLUE).rect(0, 220, W, 3, 'F');
  if (logo) doc.addImage(logo, 'PNG', M, 38, 118, 24);
  else doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(255, 255, 255).text('AccessIQ', M, 56);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(160, 175, 200).text('WEBSITE ACCESSIBILITY REPORT', W - M, 54, { align: 'right' });
  doc.setFont('helvetica', 'bold').setFontSize(28).setTextColor(255, 255, 255).text(clean(scan.host), M, 124, { maxWidth: W - 2 * M });
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(190, 202, 222).text(clean(scan.rootUrl), M, 146);
  doc.setFontSize(9).setTextColor(150, 165, 190).text(clean(`Scanned ${date}  ·  ${STANDARD_LABEL[scan.config.standard]}  ·  ${s.pages} pages  ·  ${scan.config.viewport} viewport  ·  axe-core`), M, 190);

  let y = 250;
  if (sample) {
    doc.setFillColor(243, 241, 255).setDrawColor(...VIOLET).setLineWidth(0.6).roundedRect(M, y, W - 2 * M, 34, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...VIOLET).text('SAMPLE DATA', M + 12, y + 21);
    doc.setFont('helvetica', 'normal').setTextColor(...INK).text('Generated for demonstration. These findings are not the result of scanning a real website.', M + 86, y + 21);
    y += 54;
  }

  // Score
  const ring = hexToRgb(scoreColor(s.score)) as RGB;
  drawRing(doc, M + 52, y + 52, 44, 10, s.score / 100, ring);
  doc.setFont('helvetica', 'bold').setFontSize(28).setTextColor(...INK).text(String(s.score), M + 52, y + 58, { align: 'center' });
  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED).text('OUT OF 100', M + 52, y + 71, { align: 'center' });
  const gx = M + 128;
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(...INK).text(`Grade ${s.grade.letter} · ${s.grade.label}`, gx, y + 24);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...MUTED).text(`${s.findings.toLocaleString()} failing elements · ${s.rulesFailed} rules · ${s.pages} pages`, gx, y + 42);

  // Severity tiles
  const tw = (W - 2 * M - gx + M - 3 * 8) / 4;
  SEVERITY_ORDER.forEach((sev, i) => {
    const x = gx + i * (tw + 8);
    const c = hexToRgb(SEVERITY_META[sev].hex) as RGB;
    doc.setDrawColor(...HAIR).setLineWidth(0.8).roundedRect(x, y + 56, tw, 44, 4, 4, 'S');
    doc.setFillColor(...c).rect(x, y + 56, tw, 2.5, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...INK).text(String(s.bySeverity[sev]), x + 9, y + 80);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED).text(SEVERITY_META[sev].label.toUpperCase(), x + 9, y + 93);
  });
  y += 130;

  // Executive summary
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...INK).text('Executive summary', M, y);
  y += 16;
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(40, 52, 80);
  executiveSummary(scan, s).forEach((p) => {
    const lines = doc.splitTextToSize(clean(p), W - 2 * M);
    if (y + lines.length * 13 > H - 70) {
      doc.addPage();
      y = 70;
    }
    doc.text(lines, M, y);
    y += lines.length * 13 + 7;
  });
  doc.setFontSize(8).setTextColor(...MUTED);
  const method = doc.splitTextToSize(clean(`Scoring: ${SITE_SCORE_METHOD}`), W - 2 * M);
  doc.text(method, M, y + 4);
  y += method.length * 10 + 20;

  const table = (title: string, head: string[], body: (string | number)[][], widths?: Record<number, number>) => {
    if (y > H - 140) {
      doc.addPage();
      y = 70;
    }
    doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...INK).text(title, M, y);
    autoTable(doc, {
      startY: y + 10,
      head: [head],
      body: body.map((r) => r.map((c) => clean(String(c)))),
      margin: { left: M, right: M, top: 64, bottom: 56 },
      styles: { font: 'helvetica', fontSize: 8.5, textColor: INK, cellPadding: 5, lineColor: HAIR, lineWidth: 0.5 },
      headStyles: { fillColor: [241, 244, 250], textColor: MUTED, fontStyle: 'bold', fontSize: 7.5 },
      columnStyles: widths ? Object.fromEntries(Object.entries(widths).map(([k, v]) => [k, { cellWidth: v }])) : undefined,
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 28;
  };

  table('Issues by severity', ['Severity', 'Rules failed', 'Failing elements'], SEVERITY_ORDER.map((sev) => [SEVERITY_META[sev].label, s.rulesBySeverity[sev], s.bySeverity[sev]]));
  table(
    'WCAG success criteria with failures',
    ['Criterion', 'Level', 'Principle', 'Rules', 'Elements'],
    s.criteria.map((c) => [`${c.ref.criterion} ${c.ref.name}`, c.ref.level, c.principle, c.rules.join(', '), c.findings]),
    { 0: 170 },
  );
  table(
    'Affected pages',
    ['Page', 'Score', 'Issues', 'Critical', 'Serious', 'Moderate', 'Minor'],
    [...s.pageSummaries].sort((a, b) => a.score - b.score).map((p) => [p.page.path, p.score, p.findings, p.bySeverity.critical, p.bySeverity.serious, p.bySeverity.moderate, p.bySeverity.minor]),
    { 0: 190 },
  );
  table('Recommended fixes (highest impact first)', ['Issue', 'Severity', 'Pages', 'How to fix'], topFixes(s, 12).map((f) => [f.title, f.severity, f.pages, f.fix]), { 0: 140, 1: 58, 2: 40 });

  // Running header/footer
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED);
    if (i > 1) {
      doc.text(clean(`${scan.host} · Accessibility report${sample ? ' · SAMPLE DATA' : ''}`), M, 36);
      doc.setDrawColor(...HAIR).setLineWidth(0.5).line(M, 44, W - M, 44);
    }
    doc.text(`AccessIQ · Generated ${new Date().toLocaleDateString()}`, M, H - 28);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 28, { align: 'right' });
  }
  return doc;
}

export const siteReportFilename = (scan: SiteScan) => `accessiq-${scan.host}-${scan.startedAt.slice(0, 10)}${scan.source === 'sample' ? '-sample' : ''}.pdf`;

export async function downloadSiteReport(scan: SiteScan): Promise<void> {
  const doc = await buildSiteReport(scan, await loadLogo());
  doc.save(siteReportFilename(scan));
}
