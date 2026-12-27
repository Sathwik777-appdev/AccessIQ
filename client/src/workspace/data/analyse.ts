import { SEVERITIES, SEVERITY_WEIGHT, grade } from '../../site/lib/score';
import { RULES_BY_ID } from './rules';
import { CATEGORIES } from './types';
import type { Finding, IssueCategory, PageResult, Principle, Rule, ScanListItem, Severity, SiteScan, WcagRef } from './types';

export const SITE_SCORE_METHOD =
  'Each page starts at 100 and loses points for every rule it fails: 10 for critical, 6 for serious, 3 for moderate and 1 for minor (minimum 0). The site score is the average of its page scores. It summarises automated findings and is not a WCAG conformance rating.';

const zero = (): Record<Severity, number> => ({ critical: 0, serious: 0, moderate: 0, minor: 0 });

export interface RuleGroup {
  rule: Rule;
  findings: Finding[];
  pageIds: string[];
}

export interface PageSummary {
  page: PageResult;
  score: number;
  findings: number;
  rulesFailed: number;
  bySeverity: Record<Severity, number>;
}

export interface CriterionSummary {
  ref: WcagRef;
  principle: Principle;
  rules: string[];
  findings: number;
  pages: number;
}

export interface ScanSummary {
  score: number;
  grade: ReturnType<typeof grade>;
  pages: number;
  findings: number;
  rulesFailed: number;
  elementsTested: number;
  bySeverity: Record<Severity, number>;
  rulesBySeverity: Record<Severity, number>;
  byCategory: { category: IssueCategory; findings: number; rules: number }[];
  byPrinciple: { principle: Principle | 'Best practice'; findings: number }[];
  groups: RuleGroup[];
  pageSummaries: PageSummary[];
  criteria: CriterionSummary[];
}

const severityRank: Record<Severity, number> = { critical: 0, serious: 1, moderate: 2, minor: 3 };

export function groupByRule(findings: Finding[]): RuleGroup[] {
  const map = new Map<string, RuleGroup>();
  for (const f of findings) {
    const rule = RULES_BY_ID[f.ruleId];
    if (!rule) continue;
    const g = map.get(f.ruleId) ?? { rule, findings: [], pageIds: [] };
    g.findings.push(f);
    if (!g.pageIds.includes(f.pageId)) g.pageIds.push(f.pageId);
    map.set(f.ruleId, g);
  }
  return [...map.values()].sort(
    (a, b) => severityRank[a.rule.severity] - severityRank[b.rule.severity] || b.findings.length - a.findings.length,
  );
}

export function pageScore(findings: Finding[]): number {
  const failed = new Set(findings.map((f) => f.ruleId));
  let penalty = 0;
  failed.forEach((id) => {
    const rule = RULES_BY_ID[id];
    if (rule) penalty += SEVERITY_WEIGHT[rule.severity];
  });
  return Math.max(0, 100 - penalty);
}

export function summarisePage(scan: SiteScan, page: PageResult): PageSummary {
  const fs = scan.findings.filter((f) => f.pageId === page.id);
  const bySeverity = zero();
  fs.forEach((f) => (bySeverity[RULES_BY_ID[f.ruleId].severity] += 1));
  return { page, score: pageScore(fs), findings: fs.length, rulesFailed: new Set(fs.map((f) => f.ruleId)).size, bySeverity };
}

const memo = new WeakMap<SiteScan, ScanSummary>();

export function summariseScan(scan: SiteScan): ScanSummary {
  const cached = memo.get(scan);
  if (cached) return cached;
  const groups = groupByRule(scan.findings);
  const pageSummaries = scan.pages.map((p) => summarisePage(scan, p));
  const score = pageSummaries.length ? Math.round(pageSummaries.reduce((s, p) => s + p.score, 0) / pageSummaries.length) : 100;

  const bySeverity = zero();
  const rulesBySeverity = zero();
  groups.forEach((g) => {
    bySeverity[g.rule.severity] += g.findings.length;
    rulesBySeverity[g.rule.severity] += 1;
  });

  const byCategory = CATEGORIES.map((category) => {
    const gs = groups.filter((g) => g.rule.category === category);
    return { category, findings: gs.reduce((s, g) => s + g.findings.length, 0), rules: gs.length };
  });

  const principles: (Principle | 'Best practice')[] = ['Perceivable', 'Operable', 'Understandable', 'Robust', 'Best practice'];
  const byPrinciple = principles.map((principle) => ({
    principle,
    findings: groups
      .filter((g) => (g.rule.principle ?? 'Best practice') === principle)
      .reduce((s, g) => s + g.findings.length, 0),
  }));

  const critMap = new Map<string, CriterionSummary>();
  groups.forEach((g) => {
    g.rule.wcag.forEach((ref) => {
      const c = critMap.get(ref.criterion) ?? {
        ref,
        principle: (['Perceivable', 'Operable', 'Understandable', 'Robust'] as Principle[])[Number(ref.criterion[0]) - 1],
        rules: [],
        findings: 0,
        pages: 0,
      };
      c.rules.push(g.rule.id);
      c.findings += g.findings.length;
      c.pages = Math.max(c.pages, g.pageIds.length);
      critMap.set(ref.criterion, c);
    });
  });
  const criteria = [...critMap.values()].sort((a, b) => a.ref.criterion.localeCompare(b.ref.criterion, undefined, { numeric: true }));

  const summary: ScanSummary = {
    score,
    grade: grade(score),
    pages: scan.pages.length,
    findings: scan.findings.length,
    rulesFailed: groups.length,
    elementsTested: scan.pages.reduce((s, p) => s + p.elementsTested, 0),
    bySeverity,
    rulesBySeverity,
    byCategory,
    byPrinciple,
    groups,
    pageSummaries,
    criteria,
  };
  memo.set(scan, summary);
  return summary;
}

export function toListItem(scan: SiteScan): ScanListItem {
  return {
    id: scan.id,
    host: scan.host,
    rootUrl: scan.rootUrl,
    startedAt: scan.startedAt,
    pageCount: scan.pages.length,
    findingCount: scan.findings.length,
    score: summariseScan(scan).score,
    source: scan.source,
  };
}

export type ChangeStatus = 'resolved' | 'new' | 'improved' | 'regressed' | 'unchanged';

export interface RuleChange {
  rule: Rule;
  before: number;
  after: number;
  status: ChangeStatus;
}

export interface PageChange {
  path: string;
  title: string;
  before: number | null;
  after: number | null;
}

export interface ScanComparison {
  before: ScanSummary;
  after: ScanSummary;
  rules: RuleChange[];
  pages: PageChange[];
  counts: Record<ChangeStatus, number>;
}

export function compareScans(a: SiteScan, b: SiteScan): ScanComparison {
  const before = summariseScan(a);
  const after = summariseScan(b);
  const ids = new Set([...before.groups.map((g) => g.rule.id), ...after.groups.map((g) => g.rule.id)]);
  const countOf = (s: ScanSummary, id: string) => s.groups.find((g) => g.rule.id === id)?.findings.length ?? 0;
  const rules: RuleChange[] = [...ids].map((id) => {
    const x = countOf(before, id);
    const y = countOf(after, id);
    const status: ChangeStatus = x && !y ? 'resolved' : !x && y ? 'new' : y < x ? 'improved' : y > x ? 'regressed' : 'unchanged';
    return { rule: RULES_BY_ID[id], before: x, after: y, status };
  });
  const order: ChangeStatus[] = ['new', 'regressed', 'unchanged', 'improved', 'resolved'];
  rules.sort((p, q) => order.indexOf(p.status) - order.indexOf(q.status) || severityRank[p.rule.severity] - severityRank[q.rule.severity]);
  const counts = { resolved: 0, new: 0, improved: 0, regressed: 0, unchanged: 0 } as Record<ChangeStatus, number>;
  rules.forEach((r) => (counts[r.status] += 1));

  const paths = new Set([...a.pages.map((p) => p.path), ...b.pages.map((p) => p.path)]);
  const pages: PageChange[] = [...paths].map((path) => {
    const pa = before.pageSummaries.find((p) => p.page.path === path);
    const pb = after.pageSummaries.find((p) => p.page.path === path);
    return { path, title: (pb ?? pa)!.page.title, before: pa?.score ?? null, after: pb?.score ?? null };
  });
  return { before, after, rules, pages, counts };
}

export const SEVERITY_ORDER = SEVERITIES;
