import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Copy, ExternalLink, FileSearch } from 'lucide-react';
import { ruleDocsUrl, understandingUrl } from '../data/rules';
import type { RuleGroup } from '../data/analyse';
import type { PageResult } from '../data/types';
import { SeverityBadge } from './ui';

const CopyButton: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-ink-3 transition-colors hover:bg-veil/[0.06] hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy'}
      <span className="sr-only"> {label}</span>
    </button>
  );
};

export const CodeBlock: React.FC<{ code: string; tone?: 'neutral' | 'bad' | 'good'; label: string }> = ({ code, tone = 'neutral', label }) => (
  <div className="relative overflow-hidden rounded-xl border border-veil/[0.08] bg-[#0A1634]">
    <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5">
      <span className={`font-mono text-[11px] uppercase tracking-[0.08em] ${tone === 'bad' ? 'text-[#FF8FA0]' : tone === 'good' ? 'text-[#6EE7B7]' : 'text-[#AEB9D0]'}`}>{label}</span>
      <span className="[&_button]:text-[#AEB9D0] [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
        <CopyButton text={code} label={label} />
      </span>
    </div>
    <pre className="relative overflow-x-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#E6ECF7]">
      <code>{code}</code>
    </pre>
  </div>
);

interface IssueCardProps {
  group: RuleGroup;
  pages: PageResult[];
  /** When set, only occurrences on this page are listed. */
  pageId?: string;
  defaultOpen?: boolean;
}

export const IssueCard: React.FC<IssueCardProps> = ({ group, pages, pageId, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const [showAll, setShowAll] = useState(false);
  const { rule } = group;
  const findings = pageId ? group.findings.filter((f) => f.pageId === pageId) : group.findings;
  const byPage = group.pageIds
    .map((id) => ({ page: pages.find((p) => p.id === id)!, count: group.findings.filter((f) => f.pageId === id).length }))
    .filter((x) => x.page)
    .sort((a, b) => b.count - a.count);
  const shown = showAll ? findings : findings.slice(0, 4);
  const panelId = `issue-${rule.id}${pageId ? `-${pageId}` : ''}`;

  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative panel overflow-hidden">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-veil/[0.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={rule.severity} />
              <span className="font-mono text-xs text-ink-3">{rule.id}</span>
              {rule.wcag.length ? (
                rule.wcag.map((w) => (
                  <span key={w.criterion} className="rounded-md bg-signal/[0.08] px-2 py-0.5 font-mono text-[11px] font-semibold text-signal">
                    {w.criterion} {w.level}
                  </span>
                ))
              ) : (
                <span className="rounded-md bg-veil/[0.06] px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-2">Best practice</span>
              )}
            </span>
            <span className="mt-2 block font-display text-[1.02rem] font-bold leading-snug text-ink">{rule.title}</span>
            <span className="mt-1 block text-sm text-ink-3">
              {findings.length} {findings.length === 1 ? 'element' : 'elements'}
              {!pageId && ` on ${group.pageIds.length} ${group.pageIds.length === 1 ? 'page' : 'pages'}`} · {rule.category}
            </span>
          </span>
          <ChevronDown size={20} className={`mt-1 flex-shrink-0 text-ink-3 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden"
          >
            <div className="grid gap-6 border-t border-veil/[0.07] p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="space-y-5 text-sm leading-relaxed">
                <div>
                  <h4 className="font-semibold text-ink">What’s wrong</h4>
                  <p className="mt-1 text-ink-2">{rule.summary}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-ink">Who it affects</h4>
                  <p className="mt-1 text-ink-2">{rule.impact}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-ink">How to fix it</h4>
                  <p className="mt-1 text-ink-2">{rule.fix}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-ink">References</h4>
                  <ul className="mt-1 space-y-1">
                    {rule.wcag.map((w) => (
                      <li key={w.criterion}>
                        <a href={understandingUrl(w)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-signal hover:underline">
                          WCAG {w.criterion} {w.name} (Level {w.level}) <ExternalLink size={12} aria-hidden="true" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                    <li>
                      <a href={ruleDocsUrl(rule.id)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-signal hover:underline">
                        axe-core rule: {rule.id} <ExternalLink size={12} aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  </ul>
                </div>
                {!pageId && (
                  <div>
                    <h4 className="font-semibold text-ink">Affected pages</h4>
                    <ul className="mt-2 divide-y divide-veil/[0.06] rounded-xl border border-veil/[0.08]">
                      {byPage.slice(0, 8).map(({ page, count }) => (
                        <li key={page.id}>
                          <Link to={`/app/pages/${page.id}`} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-veil/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal">
                            <FileSearch size={14} className="flex-shrink-0 text-ink-3" aria-hidden="true" />
                            <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink-2">{page.url}</span>
                            <span className="tabular-nums text-xs text-ink-3">{count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {byPage.length > 8 && <p className="mt-2 text-xs text-ink-3">and {byPage.length - 8} more pages</p>}
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-4">
                {rule.before && <CodeBlock code={rule.before} tone="bad" label="Example · before" />}
                {rule.after && <CodeBlock code={rule.after} tone="good" label="Suggested fix" />}
                <div>
                  <h4 className="text-sm font-semibold text-ink">Failing elements</h4>
                  <ul className="mt-2 space-y-2">
                    {shown.map((f) => (
                      <li key={f.id} className="rounded-xl border border-veil/[0.08] bg-veil/[0.025] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <code className="min-w-0 truncate font-mono text-[12px] text-signal">{f.selector}</code>
                          <CopyButton text={f.selector} label="selector" />
                        </div>
                        <code className="relative mt-1 block overflow-x-auto whitespace-pre font-mono text-[12px] text-ink-2">{f.html}</code>
                        {!pageId && <p className="mt-1 truncate text-[11px] text-ink-3">{pages.find((p) => p.id === f.pageId)?.path}</p>}
                      </li>
                    ))}
                  </ul>
                  {findings.length > 4 && (
                    <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-2 text-sm font-semibold text-signal hover:underline">
                      {showAll ? 'Show fewer' : `Show all ${findings.length}`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
};
