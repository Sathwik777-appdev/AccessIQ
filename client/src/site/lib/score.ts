import type { ViolationData } from '../../components/ViolationCard';

export const SEVERITIES = ['critical', 'serious', 'moderate', 'minor'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Points deducted per failed rule, by severity. Documented in the UI and in the PDF. */
export const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 10, serious: 6, moderate: 3, minor: 1 };

export const SEVERITY_META: Record<Severity, { label: string; hex: string; text: string; bg: string }> = {
  critical: { label: 'Critical', hex: '#C2185B', text: 'text-sev-critical', bg: 'bg-sev-critical' },
  serious: { label: 'Serious', hex: '#F5841F', text: 'text-sev-serious', bg: 'bg-sev-serious' },
  moderate: { label: 'Moderate', hex: '#6B7A00', text: 'text-sev-moderate', bg: 'bg-sev-moderate' },
  minor: { label: 'Minor', hex: '#2F6BEA', text: 'text-sev-minor', bg: 'bg-sev-minor' },
};

export const PRINCIPLES = ['Perceivable', 'Operable', 'Understandable', 'Robust'] as const;

export const SCORE_METHOD =
  'AccessIQ score: starts at 100 and deducts 10 per critical, 6 per serious, 3 per moderate and 1 per minor failed rule (minimum 0). It summarises automated results only and is not a WCAG conformance rating.';

export function asSeverity(s: string): Severity {
  return (SEVERITIES as readonly string[]).includes(s) ? (s as Severity) : 'minor';
}

/** Severity-weighted 0–100 score over failed rules. */
export function accessibilityScore(violations: Pick<ViolationData, 'severity'>[]): number {
  const penalty = violations.reduce((sum, v) => sum + SEVERITY_WEIGHT[asSeverity(v.severity)], 0);
  return Math.max(0, 100 - penalty);
}

export function grade(score: number): { letter: string; label: string } {
  if (score >= 90) return { letter: 'A', label: 'Excellent' };
  if (score >= 75) return { letter: 'B', label: 'Good' };
  if (score >= 60) return { letter: 'C', label: 'Needs work' };
  if (score >= 40) return { letter: 'D', label: 'Poor' };
  return { letter: 'F', label: 'Critical' };
}

/** Print-safe score colour (used by the PDF). */
export function scoreColor(score: number): string {
  if (score >= 75) return '#0B7A53';
  if (score >= 60) return '#6B7A00';
  if (score >= 40) return '#F5841F';
  return '#C2185B';
}

/** Theme-aware score colour token (CSS variable name), for on-screen use in light and navy sections. */
export function scoreToken(score: number): 'pass' | 'sev-moderate' | 'sev-serious' | 'sev-critical' {
  if (score >= 75) return 'pass';
  if (score >= 60) return 'sev-moderate';
  if (score >= 40) return 'sev-serious';
  return 'sev-critical';
}

/** WCAG principle from a criterion like "1.4.3" (first digit), falling back to the stored principle. */
export function principleOf(v: Pick<ViolationData, 'wcagCriterion' | 'principle'>): (typeof PRINCIPLES)[number] {
  const n = Number.parseInt(String(v.wcagCriterion ?? '').split('.')[0], 10);
  if (n >= 1 && n <= 4) return PRINCIPLES[n - 1];
  const p = PRINCIPLES.find((x) => x.toLowerCase() === String(v.principle ?? '').toLowerCase());
  return p ?? 'Robust';
}

export interface AuditSummary {
  score: number;
  grade: { letter: string; label: string };
  rulesFailed: number;
  elements: number;
  bySeverity: Record<Severity, number>;
  elementsBySeverity: Record<Severity, number>;
  byPrinciple: { name: (typeof PRINCIPLES)[number]; rules: number; elements: number }[];
  byLevel: { level: string; rules: number }[];
  sorted: ViolationData[];
}

export function summarise(violations: ViolationData[]): AuditSummary {
  const sorted = [...violations].sort(
    (a, b) =>
      SEVERITIES.indexOf(asSeverity(a.severity)) - SEVERITIES.indexOf(asSeverity(b.severity)) || b.nodeCount - a.nodeCount,
  );
  const bySeverity = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const elementsBySeverity = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const principle = new Map<string, { rules: number; elements: number }>(PRINCIPLES.map((p) => [p, { rules: 0, elements: 0 }]));
  const levels = new Map<string, number>();
  for (const v of violations) {
    const s = asSeverity(v.severity);
    bySeverity[s] += 1;
    elementsBySeverity[s] += v.nodeCount;
    const p = principle.get(principleOf(v))!;
    p.rules += 1;
    p.elements += v.nodeCount;
    const lvl = v.wcagLevel || 'Best practice';
    levels.set(lvl, (levels.get(lvl) ?? 0) + 1);
  }
  const score = accessibilityScore(violations);
  return {
    score,
    grade: grade(score),
    rulesFailed: violations.length,
    elements: violations.reduce((n, v) => n + v.nodeCount, 0),
    bySeverity,
    elementsBySeverity,
    byPrinciple: PRINCIPLES.map((name) => ({ name, ...principle.get(name)! })),
    byLevel: [...levels.entries()].map(([level, rules]) => ({ level, rules })).sort((a, b) => a.level.localeCompare(b.level)),
    sorted,
  };
}

/** Human-readable issue title: axe's "Ensure …" description, with the instruction verb dropped. */
export function issueTitle(v: Pick<ViolationData, 'description' | 'help' | 'wcagCriterionName' | 'ruleId'>): string {
  const base = (v.description || v.help || v.wcagCriterionName || v.ruleId || '').trim();
  const stripped = base.replace(/^ensures?\s+(that\s+)?/i, '');
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}
