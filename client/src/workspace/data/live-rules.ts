/**
 * Turns the axe-core rule metadata a live scan returns into workspace Rules.
 * Curated rules (rules.ts) win when they exist; anything else axe reports is built from its tags.
 */
import { RULES_BY_ID } from './rules';
import type { IssueCategory, Principle, Rule, Severity, WcagRef } from './types';

/** Raw rule metadata as stored by the server (one entry per failing axe rule). */
export interface RawRule {
  id: string;
  help: string | null;
  description: string;
  helpUrl: string;
  severity: Severity;
  tags: string[];
  wcagCriterion: string;
  wcagCriterionName: string;
  principle: string;
  remediation: string | null;
  suggestedFixSnippet: string | null;
  userImpact: string | null;
  /** HTML of the first failing element */
  example: string;
}

type Level = WcagRef['level'];
/** WCAG 2.2 success criteria: number → [name, level, version introduced] */
const CRITERIA: Record<string, [string, Level, WcagRef['since']]> = {
  '1.1.1': ['Non-text Content', 'A', '2.0'],
  '1.2.1': ['Audio-only and Video-only (Prerecorded)', 'A', '2.0'],
  '1.2.2': ['Captions (Prerecorded)', 'A', '2.0'],
  '1.2.3': ['Audio Description or Media Alternative (Prerecorded)', 'A', '2.0'],
  '1.2.4': ['Captions (Live)', 'AA', '2.0'],
  '1.2.5': ['Audio Description (Prerecorded)', 'AA', '2.0'],
  '1.3.1': ['Info and Relationships', 'A', '2.0'],
  '1.3.2': ['Meaningful Sequence', 'A', '2.0'],
  '1.3.3': ['Sensory Characteristics', 'A', '2.0'],
  '1.3.4': ['Orientation', 'AA', '2.1'],
  '1.3.5': ['Identify Input Purpose', 'AA', '2.1'],
  '1.3.6': ['Identify Purpose', 'AAA', '2.1'],
  '1.4.1': ['Use of Color', 'A', '2.0'],
  '1.4.2': ['Audio Control', 'A', '2.0'],
  '1.4.3': ['Contrast (Minimum)', 'AA', '2.0'],
  '1.4.4': ['Resize Text', 'AA', '2.0'],
  '1.4.5': ['Images of Text', 'AA', '2.0'],
  '1.4.6': ['Contrast (Enhanced)', 'AAA', '2.0'],
  '1.4.10': ['Reflow', 'AA', '2.1'],
  '1.4.11': ['Non-text Contrast', 'AA', '2.1'],
  '1.4.12': ['Text Spacing', 'AA', '2.1'],
  '1.4.13': ['Content on Hover or Focus', 'AA', '2.1'],
  '2.1.1': ['Keyboard', 'A', '2.0'],
  '2.1.2': ['No Keyboard Trap', 'A', '2.0'],
  '2.1.4': ['Character Key Shortcuts', 'A', '2.1'],
  '2.2.1': ['Timing Adjustable', 'A', '2.0'],
  '2.2.2': ['Pause, Stop, Hide', 'A', '2.0'],
  '2.2.4': ['Interruptions', 'AAA', '2.0'],
  '2.3.1': ['Three Flashes or Below Threshold', 'A', '2.0'],
  '2.4.1': ['Bypass Blocks', 'A', '2.0'],
  '2.4.2': ['Page Titled', 'A', '2.0'],
  '2.4.3': ['Focus Order', 'A', '2.0'],
  '2.4.4': ['Link Purpose (In Context)', 'A', '2.0'],
  '2.4.5': ['Multiple Ways', 'AA', '2.0'],
  '2.4.6': ['Headings and Labels', 'AA', '2.0'],
  '2.4.7': ['Focus Visible', 'AA', '2.0'],
  '2.4.9': ['Link Purpose (Link Only)', 'AAA', '2.0'],
  '2.4.11': ['Focus Not Obscured (Minimum)', 'AA', '2.2'],
  '2.5.1': ['Pointer Gestures', 'A', '2.1'],
  '2.5.2': ['Pointer Cancellation', 'A', '2.1'],
  '2.5.3': ['Label in Name', 'A', '2.1'],
  '2.5.4': ['Motion Actuation', 'A', '2.1'],
  '2.5.7': ['Dragging Movements', 'AA', '2.2'],
  '2.5.8': ['Target Size (Minimum)', 'AA', '2.2'],
  '3.1.1': ['Language of Page', 'A', '2.0'],
  '3.1.2': ['Language of Parts', 'AA', '2.0'],
  '3.2.1': ['On Focus', 'A', '2.0'],
  '3.2.2': ['On Input', 'A', '2.0'],
  '3.2.3': ['Consistent Navigation', 'AA', '2.0'],
  '3.2.4': ['Consistent Identification', 'AA', '2.0'],
  '3.2.6': ['Consistent Help', 'A', '2.2'],
  '3.3.1': ['Error Identification', 'A', '2.0'],
  '3.3.2': ['Labels or Instructions', 'A', '2.0'],
  '3.3.3': ['Error Suggestion', 'AA', '2.0'],
  '3.3.4': ['Error Prevention (Legal, Financial, Data)', 'AA', '2.0'],
  '3.3.7': ['Redundant Entry', 'A', '2.2'],
  '3.3.8': ['Accessible Authentication (Minimum)', 'AA', '2.2'],
  '4.1.2': ['Name, Role, Value', 'A', '2.0'],
  '4.1.3': ['Status Messages', 'AA', '2.1'],
};

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const PRINCIPLES: Principle[] = ['Perceivable', 'Operable', 'Understandable', 'Robust'];

/** "wcag143" → "1.4.3"; "wcag2411" → "2.4.11" */
function criteriaFromTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const m = t.match(/^wcag(\d)(\d)(\d{1,2})$/);
    if (m) out.push(`${m[1]}.${m[2]}.${m[3]}`);
  }
  return [...new Set(out)];
}

function wcagRefs(raw: RawRule): WcagRef[] {
  return criteriaFromTags(raw.tags).flatMap((c): WcagRef[] => {
    const known = CRITERIA[c];
    if (known) return [{ criterion: c, name: known[0], level: known[1], slug: slugify(known[0]), since: known[2] }];
    // 4.1.1 Parsing (obsolete in 2.2) and anything newer than this table: skip rather than guess
    return [];
  });
}

function categoryOf(id: string, tags: string[]): IssueCategory {
  if (/^(document-title|html-|meta-|valid-lang)/.test(id)) return 'Page setup';
  if (/link|bypass|skip/.test(id)) return 'Links & navigation';
  if (/contrast/.test(id)) return 'Colour & contrast';
  if (/focus|tabindex|accesskeys|scrollable|target-size/.test(id)) return 'Keyboard & focus';
  if (/^aria-/.test(id)) return 'ARIA';
  const has = (c: string) => tags.includes(`cat.${c}`);
  if (has('text-alternatives') || has('time-and-media')) return 'Images & media';
  if (has('color')) return 'Colour & contrast';
  if (has('forms') || /button|input|select|label|autocomplete/.test(id)) return 'Forms & controls';
  if (has('keyboard')) return 'Keyboard & focus';
  if (has('aria') || has('name-role-value')) return 'ARIA';
  if (has('language')) return 'Page setup';
  return 'Structure & semantics';
}

export function ruleFromRaw(raw: RawRule): Rule {
  const curated = RULES_BY_ID[raw.id];
  if (curated) return { ...curated, severity: raw.severity };

  const wcag = wcagRefs(raw);
  const principle = wcag.length
    ? PRINCIPLES[Number(wcag[0].criterion[0]) - 1] ?? null
    : null;
  return {
    id: raw.id,
    title: raw.help || raw.description,
    summary: raw.description,
    impact: raw.userImpact || 'People using assistive technology or keyboard navigation may be blocked or slowed down by this element.',
    severity: raw.severity,
    principle,
    wcag,
    category: categoryOf(raw.id, raw.tags),
    fix: raw.remediation || 'See the rule documentation for how to fix this.',
    before: raw.example,
    after: raw.suggestedFixSnippet || '',
  };
}

/** Make rules from a live scan resolvable everywhere RULES_BY_ID is read. */
export function registerRules(raws: Record<string, RawRule>): void {
  for (const raw of Object.values(raws)) {
    if (!RULES_BY_ID[raw.id] || RULES_BY_ID[raw.id].severity !== raw.severity) RULES_BY_ID[raw.id] = ruleFromRaw(raw);
  }
}
