import { SEVERITY_META } from '../../site/lib/score';
import { STANDARD_LABEL } from '../data/rules';
import type { ScanSummary } from '../data/analyse';
import type { SiteScan } from '../data/types';

/** Plain-language executive summary shared by the on-screen preview and the PDF. */
export function executiveSummary(scan: SiteScan, s: ScanSummary): string[] {
  const std = STANDARD_LABEL[scan.config.standard];
  const crit = s.rulesBySeverity.critical;
  const worst = [...s.pageSummaries].sort((a, b) => a.score - b.score)[0];
  const sitewide = s.groups.filter((g) => g.pageIds.length === s.pages && s.pages > 1);
  const paras = [
    `AccessIQ tested ${s.pages} ${s.pages === 1 ? 'page' : 'pages'} of ${scan.host} against ${std} and found ${s.findings.toLocaleString()} failing elements across ${s.rulesFailed} rules. The site scores ${s.score}/100 (grade ${s.grade.letter}, ${s.grade.label.toLowerCase()}).`,
  ];
  if (crit) {
    const names = s.groups.filter((g) => g.rule.severity === 'critical').slice(0, 3).map((g) => g.rule.title.toLowerCase());
    paras.push(`${crit} critical ${crit === 1 ? 'rule fails' : 'rules fail'}, which can stop people completing tasks entirely: ${names.join('; ')}. These should be fixed first.`);
  } else {
    paras.push('No critical issues were found. The remaining issues make the site harder, rather than impossible, to use.');
  }
  if (sitewide.length) {
    paras.push(`${sitewide.length} ${sitewide.length === 1 ? 'issue appears' : 'issues appear'} on every page, which usually means a shared template (header, footer or navigation). Fixing ${sitewide.length === 1 ? 'it' : 'them'} once improves every page.`);
  }
  if (worst && s.pages > 1) paras.push(`The lowest-scoring page is ${worst.page.path} (${worst.score}/100).`);
  paras.push('Automated testing finds many, but not all, accessibility barriers. Pair these results with manual keyboard and screen reader checks before claiming conformance.');
  return paras;
}

export function topFixes(s: ScanSummary, n = 5) {
  return s.groups.slice(0, n).map((g) => ({
    title: g.rule.title,
    severity: SEVERITY_META[g.rule.severity].label,
    fix: g.rule.fix,
    elements: g.findings.length,
    pages: g.pageIds.length,
  }));
}
