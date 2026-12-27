/**
 * A ready-to-paste prompt that asks an AI coding assistant to fix the issues a scan found.
 * Shared by the PDF report and the "Copy AI prompt" button, so both always match.
 * Plain ASCII only: it's printed with the standard PDF fonts.
 */
import { SEVERITY_META } from '../../site/lib/score';
import { STANDARD_LABEL } from '../data/rules';
import type { ScanSummary } from '../data/analyse';
import type { SiteScan } from '../data/types';

/** Examples listed per issue; the rest are summarised so the prompt stays a usable size. */
export const PROMPT_EXAMPLES_PER_ISSUE = 8;
const HTML_CHARS = 220;

const ascii = (s: string) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim();

const snippet = (html: string) => {
  const one = ascii(html);
  return one.length > HTML_CHARS ? `${one.slice(0, HTML_CHARS)}...` : one;
};

export function buildFixPrompt(scan: SiteScan, s: ScanSummary): string {
  const std = STANDARD_LABEL[scan.config.standard];
  const pageById = new Map(scan.pages.map((p) => [p.id, p]));
  const date = scan.startedAt.slice(0, 10);
  const out: string[] = [];

  out.push(
    `You are a senior front-end engineer and web accessibility specialist. Help me fix the accessibility issues an automated audit found on my website, so it meets ${std}.`,
    '',
    '## Context',
    `- Website: ${scan.rootUrl}`,
    `- Audit: AccessIQ (axe-core in headless Chromium), ${date}, ${scan.config.viewport} viewport`,
    `- Pages tested: ${s.pages}. Score: ${s.score}/100 (grade ${s.grade.letter}).`,
    `- Found: ${s.findings} failing elements across ${s.rulesFailed} rules (critical ${s.bySeverity.critical}, serious ${s.bySeverity.serious}, moderate ${s.bySeverity.moderate}, minor ${s.bySeverity.minor}).`,
    '',
    '## How to work',
    "1. I'll share my source code (or you can read it, if you have access to my project). Find the component, template or stylesheet that renders each element below. The selectors and HTML come from the rendered page, so search for distinctive classes, ids or text rather than expecting an exact match.",
    '2. Fix the issues in the order listed: critical first, then serious, moderate and minor.',
    '3. When the same issue repeats on many pages, it usually comes from a shared template such as a header, footer or navigation. Fix it once at the source.',
    "4. Keep the visual design and behaviour unchanged unless a fix needs a change; for colour contrast, adjust colours as little as possible and say which values you changed.",
    '5. Prefer native HTML elements and attributes over ARIA. Never hide content from assistive technology just to silence a warning.',
    "6. Don't invent content you can't see. If an image's purpose, a link's destination or a field's meaning isn't clear, ask me or mark it TODO instead of guessing.",
    '',
    '## What to give back',
    '- For each issue: the file(s) you changed, the code change (before and after), and one sentence on why it fixes the problem.',
    "- A list of anything you couldn't fix, and why.",
    '- A short manual test plan: keyboard-only navigation, a screen reader check (VoiceOver or NVDA) and zoom to 200%, covering the changed areas.',
    '',
    '## Issues to fix',
  );

  s.groups.forEach((g, i) => {
    const r = g.rule;
    const wcag = r.wcag.length
      ? r.wcag.map((w) => `${w.criterion} ${w.name} (Level ${w.level})`).join('; ')
      : 'Best practice (not a WCAG requirement)';
    out.push(
      '',
      `### ${i + 1}. ${ascii(r.title)} [${SEVERITY_META[r.severity].label}]`,
      `- axe rule: ${r.id}`,
      `- WCAG: ${wcag}`,
      `- Where: ${g.findings.length} element${g.findings.length === 1 ? '' : 's'} on ${g.pageIds.length} page${g.pageIds.length === 1 ? '' : 's'}`,
      `- Problem: ${ascii(r.summary)}`,
      `- Who is affected: ${ascii(r.impact)}`,
      `- How to fix: ${ascii(r.fix)}`,
    );
    if (r.before && r.after) {
      out.push(`- Example: change \`${snippet(r.before)}\` to \`${snippet(r.after)}\``);
    }
    out.push('- Affected elements:');
    g.findings.slice(0, PROMPT_EXAMPLES_PER_ISSUE).forEach((f) => {
      const page = pageById.get(f.pageId);
      out.push(`  - Page ${page?.url ?? 'unknown'} | selector \`${ascii(f.selector)}\` | HTML \`${snippet(f.html)}\``);
    });
    const rest = g.findings.length - PROMPT_EXAMPLES_PER_ISSUE;
    if (rest > 0) {
      out.push(`  - ...and ${rest} more element${rest === 1 ? '' : 's'} with the same problem. Fix the pattern, then check similar elements.`);
    }
  });

  out.push(
    '',
    '## Before you finish',
    '- Re-check each changed element against the rule above.',
    '- Automated checks find many but not all barriers, so also review focus order, visible focus, headings and form labels in the changed areas.',
  );
  if (scan.source === 'sample') {
    out.unshift('NOTE: this prompt was generated from AccessIQ sample data for a fictional store, for demonstration only.', '');
  }
  return out.join('\n');
}
