/**
 * Builds a downloadable, text-searchable PDF audit report from a scan result.
 * Loaded on demand (dynamic import) so jsPDF never ships in the initial bundle.
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ScanResultDetail } from '../../services/api';
import { SCORE_METHOD, SEVERITIES, SEVERITY_META, asSeverity, issueTitle, scoreColor, summarise } from './score';

type RGB = [number, number, number];
const NAVY: RGB = [7, 13, 28];
const INK: RGB = [17, 24, 39];
const MUTED: RGB = [90, 99, 115];
const HAIR: RGB = [226, 230, 236];
const AQUA: RGB = [24, 170, 156];

export const hexToRgb = (hex: string): RGB => {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Darker severity tones for print on white (screen tones are tuned for the dark UI). */
const PRINT_SEV: Record<string, RGB> = {
  critical: [196, 30, 58],
  serious: [194, 88, 12],
  moderate: [161, 128, 0],
  minor: [37, 99, 235],
};

// Standard PDF fonts only cover Windows-1252; replace anything else so text never garbles.
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export const clean = (s: string | null | undefined): string =>
  String(s ?? '')
    .replace(/\s/g, ' ')
    .replace(/[^ -~\u00a1-\u00ff]/g, (ch) => (CP1252_EXTRA.includes(ch) ? ch : '?'));

export async function loadLogo(): Promise<string | null> {
  try {
    const res = await fetch('/logo-on-dark.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Draws a ring gauge from line segments (jsPDF has no arc primitive). */
export function drawRing(doc: jsPDF, cx: number, cy: number, r: number, width: number, pct: number, color: RGB) {
  const seg = (from: number, to: number, rgb: RGB) => {
    doc.setDrawColor(...rgb);
    doc.setLineWidth(width);
    doc.setLineCap('round');
    const steps = Math.max(2, Math.ceil((to - from) * 120));
    for (let i = 0; i < steps; i++) {
      const a1 = -Math.PI / 2 + 2 * Math.PI * (from + ((to - from) * i) / steps);
      const a2 = -Math.PI / 2 + 2 * Math.PI * (from + ((to - from) * (i + 1)) / steps);
      doc.line(cx + r * Math.cos(a1), cy + r * Math.sin(a1), cx + r * Math.cos(a2), cy + r * Math.sin(a2));
    }
  };
  seg(0, 1, [236, 239, 244]);
  if (pct > 0) seg(0, Math.min(1, pct), color);
}

/** Builds the report document. Separate from download so it can be rendered/tested headlessly. */
export async function buildAuditReport(result: ScanResultDetail, logo: string | null = null): Promise<jsPDF> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const summary = summarise(result.violations);
  const host = hostOf(result.url);
  const scanned = new Date(result.timestamp);
  const dateStr = scanned.toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });

  doc.setProperties({
    title: `Accessibility audit — ${host}`,
    subject: 'WCAG 2.2 AA automated accessibility audit',
    author: 'AccessIQ',
    creator: 'AccessIQ',
    keywords: 'accessibility, WCAG, audit',
  });

  // ── Cover band ───────────────────────────────────────────
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 230, 'F');
  doc.setFillColor(...AQUA);
  doc.rect(0, 230, W, 3, 'F');
  if (logo) doc.addImage(logo, 'PNG', M, 40, 118, 24);
  else {
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(255, 255, 255).text('AccessIQ', M, 58);
  }
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(160, 172, 190);
  doc.text('ACCESSIBILITY AUDIT REPORT', W - M, 56, { align: 'right' });

  doc.setFont('helvetica', 'bold').setFontSize(30).setTextColor(255, 255, 255);
  doc.text(clean(host), M, 130, { maxWidth: W - 2 * M });
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(190, 200, 215);
  doc.text(doc.splitTextToSize(clean(result.url), W - 2 * M).slice(0, 2), M, 152);
  doc.setFontSize(9).setTextColor(150, 162, 180);
  doc.text(
    clean(`Scanned ${dateStr}  ·  WCAG ${result.wcagVersion} ${result.conformanceTarget}  ·  ${result.tool}  ·  Ref AIQ-${result.id.slice(0, 8).toUpperCase()}`),
    M,
    196,
  );

  // ── Score + key figures ──────────────────────────────────
  let y = 270;
  const scoreRgb = hexToRgb(scoreColor(summary.score)).map((v) => Math.round(v * 0.82)) as RGB;
  drawRing(doc, M + 58, y + 58, 50, 11, summary.score / 100, scoreRgb);
  doc.setFont('helvetica', 'bold').setFontSize(30).setTextColor(...INK);
  doc.text(String(summary.score), M + 58, y + 64, { align: 'center' });
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUTED);
  doc.text('OUT OF 100', M + 58, y + 78, { align: 'center' });

  const gx = M + 140;
  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...INK);
  doc.text(`Grade ${summary.grade.letter} · ${summary.grade.label}`, gx, y + 30);
  doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...MUTED);
  const verdict =
    summary.rulesFailed === 0
      ? 'No automated accessibility failures were detected on this page. Manual testing with a keyboard and screen reader is still recommended.'
      : `${summary.rulesFailed} accessibility rules failed across ${summary.elements} page elements. ${summary.bySeverity.critical + summary.bySeverity.serious} of them are critical or serious and should be fixed first.`;
  doc.text(doc.splitTextToSize(clean(verdict), W - gx - M), gx, y + 50);

  // Stat tiles
  y += 140;
  const tiles: [string, number, RGB][] = SEVERITIES.map((s) => [SEVERITY_META[s].label, summary.bySeverity[s], PRINT_SEV[s]]);
  const tw = (W - 2 * M - 3 * 10) / 4;
  tiles.forEach(([label, value, rgb], i) => {
    const x = M + i * (tw + 10);
    doc.setDrawColor(...HAIR).setLineWidth(0.8).setFillColor(248, 250, 252);
    doc.roundedRect(x, y, tw, 64, 6, 6, 'FD');
    doc.setFillColor(...rgb).rect(x, y + 10, 3, 44, 'F');
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...MUTED).text(label.toUpperCase(), x + 14, y + 22);
    doc.setFont('helvetica', 'bold').setFontSize(22).setTextColor(...INK).text(String(value), x + 14, y + 50);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUTED);
    doc.text(`${summary.elementsBySeverity[SEVERITIES[i]]} el.`, x + tw - 10, y + 50, { align: 'right' });
  });

  // ── Charts: severity & principle bars ────────────────────
  y += 96;
  const colW = (W - 2 * M - 24) / 2;
  const barChart = (x: number, title: string, rows: { label: string; value: number; rgb: RGB }[]) => {
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...INK).text(title, x, y);
    const max = Math.max(1, ...rows.map((r) => r.value));
    rows.forEach((r, i) => {
      const ry = y + 20 + i * 26;
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...MUTED).text(r.label, x, ry + 8);
      const bx = x + 84;
      const bw = colW - 84 - 30;
      doc.setFillColor(238, 241, 245).roundedRect(bx, ry, bw, 10, 3, 3, 'F');
      if (r.value > 0) doc.setFillColor(...r.rgb).roundedRect(bx, ry, Math.max(6, (bw * r.value) / max), 10, 3, 3, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...INK).text(String(r.value), x + colW, ry + 8, { align: 'right' });
    });
  };
  barChart(
    M,
    'Failed rules by severity',
    SEVERITIES.map((s) => ({ label: SEVERITY_META[s].label, value: summary.bySeverity[s], rgb: PRINT_SEV[s] })),
  );
  barChart(
    M + colW + 24,
    'Affected elements by WCAG principle',
    summary.byPrinciple.map((p) => ({ label: p.name, value: p.elements, rgb: [24, 120, 160] as RGB })),
  );

  // Methodology note
  y += 140;
  doc.setDrawColor(...HAIR).setLineWidth(0.8).line(M, y, W - M, y);
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...INK).text('About this report', M, y + 18);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...MUTED);
  const note = `${SCORE_METHOD} Automated testing finds many common barriers but cannot confirm full conformance; review key journeys manually with assistive technology.${
    result.error ? ` Note: this scan reported a partial result (${result.error}).` : ''
  }`;
  doc.text(doc.splitTextToSize(clean(note), W - 2 * M), M, y + 32);

  // ── Issue summary table ──────────────────────────────────
  if (summary.sorted.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...INK).text('Issues at a glance', M, 70);
    doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(...MUTED);
    doc.text('Ordered by severity, then by the number of affected elements.', M, 88);
    autoTable(doc, {
      startY: 104,
      margin: { left: M, right: M, top: 60, bottom: 60 },
      head: [['#', 'Severity', 'Issue', 'WCAG', 'Level', 'Elements']],
      body: summary.sorted.map((v, i) => [
        String(i + 1),
        SEVERITY_META[asSeverity(v.severity)].label,
        clean(issueTitle(v)),
        clean(v.wcagCriterion),
        clean(v.wcagLevel || '—'),
        String(v.nodeCount),
      ]),
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 6, textColor: INK, lineColor: HAIR, lineWidth: 0.5 },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 62 }, 3: { cellWidth: 48 }, 4: { cellWidth: 40 }, 5: { cellWidth: 56, halign: 'right' } },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          data.cell.styles.textColor = PRINT_SEV[asSeverity(String(summary.sorted[data.row.index]?.severity))];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // ── Detailed findings ──────────────────────────────────
    doc.addPage();
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...INK).text('Detailed findings', M, 70);
    y = 100;
    const ensure = (h: number) => {
      if (y + h > H - 70) {
        doc.addPage();
        y = 70;
      }
    };
    const para = (text: string, size: number, color: RGB, style: 'normal' | 'bold' = 'normal', font = 'helvetica', gap = 4) => {
      doc.setFont(font, style).setFontSize(size).setTextColor(...color);
      const lines = doc.splitTextToSize(clean(text), W - 2 * M - 16) as string[];
      const lh = size * 1.35;
      for (const line of lines) {
        ensure(lh);
        doc.text(line, M + 16, y);
        y += lh;
      }
      y += gap;
    };

    summary.sorted.forEach((v, i) => {
      const sev = asSeverity(v.severity);
      ensure(80);
      const top = y - 12;
      const startPage = doc.getNumberOfPages();
      doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(...PRINT_SEV[sev]);
      doc.text(`${i + 1}. ${SEVERITY_META[sev].label.toUpperCase()}  ·  WCAG ${clean(v.wcagCriterion)}${v.wcagLevel ? ` (${clean(v.wcagLevel)})` : ''}  ·  ${v.nodeCount} element${v.nodeCount === 1 ? '' : 's'}`, M + 16, y);
      y += 16;
      para(issueTitle(v), 12, INK, 'bold', 'helvetica', 2);
      para(`${v.wcagCriterionName ? `${v.wcagCriterionName} · ` : ''}Rule: ${v.ruleId}`, 9, MUTED);
      if (v.userImpact) para(`Who is affected: ${v.userImpact}`, 9.5, MUTED);
      if (v.remediation) para(`How to fix: ${v.remediation}`, 9.5, INK);
      if (v.selector) para(`Selector: ${v.selector}`, 8.5, MUTED, 'normal', 'courier');
      if (v.htmlSnippet) para(v.htmlSnippet.slice(0, 400), 8.5, MUTED, 'normal', 'courier');
      if (v.suggestedFixSnippet) para(`Suggested: ${v.suggestedFixSnippet.slice(0, 400)}`, 8.5, [15, 110, 80], 'normal', 'courier');
      if (v.helpUrl) {
        ensure(14);
        doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(37, 99, 235);
        doc.textWithLink('Rule reference', M + 16, y, { url: v.helpUrl });
        y += 14;
      }
      // Severity rail for this finding, on every page it spans
      const endPage = doc.getNumberOfPages();
      for (let p = startPage; p <= endPage; p++) {
        doc.setPage(p);
        const from = p === startPage ? top : 58;
        const to = p === endPage ? y - 6 : H - 70;
        if (to > from) doc.setFillColor(...PRINT_SEV[sev]).rect(M, from, 3, to - from, 'F');
      }
      y += 10;
      doc.setDrawColor(...HAIR).setLineWidth(0.6).line(M, y - 6, W - M, y - 6);
      y += 8;
    });
  }

  // ── Running header/footer on every page ─────────────────
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUTED);
    if (p > 1) {
      doc.text(clean(`AccessIQ  ·  ${host}`), M, 36);
      doc.text(clean(dateStr), W - M, 36, { align: 'right' });
      doc.setDrawColor(...HAIR).setLineWidth(0.5).line(M, 44, W - M, 44);
    }
    doc.setDrawColor(...HAIR).setLineWidth(0.5).line(M, H - 40, W - M, H - 40);
    doc.text('Automated WCAG 2.2 AA audit · not a certificate of conformance', M, H - 26);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 26, { align: 'right' });
  }

  return doc;
}

export function reportFilename(result: ScanResultDetail): string {
  return `accessiq-audit-${hostOf(result.url).replace(/[^a-z0-9.-]/gi, '_')}-${new Date(result.timestamp).toISOString().slice(0, 10)}.pdf`;
}

export async function downloadAuditReport(result: ScanResultDetail): Promise<void> {
  const doc = await buildAuditReport(result, await loadLogo());
  doc.save(reportFilename(result));
}
