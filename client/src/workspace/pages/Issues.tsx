import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import { SEVERITY_META } from '../../site/lib/score';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, summariseScan } from '../data/analyse';
import { CATEGORIES } from '../data/types';
import type { IssueCategory, Severity } from '../data/types';
import { IssueCard } from '../components/IssueCard';
import { PageIntro } from '../components/ui';
import { EmptyState, LoadingState } from '../components/States';

type Level = 'A' | 'AA' | 'AAA' | 'BP';
const LEVELS: { key: Level; label: string }[] = [
  { key: 'A', label: 'Level A' },
  { key: 'AA', label: 'Level AA' },
  { key: 'AAA', label: 'Level AAA' },
  { key: 'BP', label: 'Best practice' },
];

const toggle = <T,>(set: T[], v: T) => (set.includes(v) ? set.filter((x) => x !== v) : [...set, v]);

export const Issues: React.FC = () => {
  const { current, loading } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [severities, setSeverities] = useState<Severity[]>(() => (params.get('severity') ? [params.get('severity') as Severity] : []));
  const [category, setCategory] = useState<IssueCategory | null>(() => (params.get('category') as IssueCategory) || null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [pageId, setPageId] = useState<string>('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const summary = useMemo(() => (current ? summariseScan(current) : null), [current]);

  const filtered = useMemo(() => {
    if (!summary || !current) return [];
    const q = query.trim().toLowerCase();
    return summary.groups.filter((g) => {
      if (severities.length && !severities.includes(g.rule.severity)) return false;
      if (category && g.rule.category !== category) return false;
      if (levels.length) {
        const ruleLevels: Level[] = g.rule.wcag.length ? g.rule.wcag.map((w) => w.level) : ['BP'];
        if (!ruleLevels.some((l) => levels.includes(l))) return false;
      }
      if (pageId && !g.pageIds.includes(pageId)) return false;
      if (q) {
        const hay = `${g.rule.title} ${g.rule.id} ${g.rule.summary} ${g.rule.wcag.map((w) => `${w.criterion} ${w.name}`).join(' ')} ${g.findings.map((f) => f.selector).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [summary, current, query, severities, category, levels, pageId]);

  if (loading || !current || !summary) return <LoadingState label="Loading issues" />;

  const filtersOn = query || severities.length || category || levels.length || pageId;
  const clear = () => {
    setQuery('');
    setSeverities([]);
    setCategory(null);
    setLevels([]);
    setPageId('');
    setParams({}, { replace: true });
  };
  const elementCount = filtered.reduce((s, g) => s + (pageId ? g.findings.filter((f) => f.pageId === pageId).length : g.findings.length), 0);

  return (
    <>
      <PageIntro
        eyebrow="Issues explorer"
        title={`${summary.rulesFailed} rules failed on ${current.host}`}
        lead="Every failed rule with the elements it affects, the WCAG criteria it maps to and how to fix it. Filter by severity, category, conformance level or page."
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        {/* Filters */}
        <div className="lg:hidden">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="issue-filters"
            onClick={() => setFiltersOpen((o) => !o)}
            className="site-btn-secondary min-h-[44px] w-full justify-between px-4 text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters
              {filtersOn ? <span className="rounded-full bg-signal px-2 py-0.5 text-[11px] font-bold text-white">On</span> : null}
            </span>
            <span className="text-xs text-ink-3">{filtersOpen ? 'Hide' : 'Show'}</span>
          </button>
        </div>
        <aside id="issue-filters" aria-label="Filters" className={`space-y-6 lg:sticky lg:top-24 lg:block lg:self-start ${filtersOpen ? '' : 'hidden'}`}>
          <div className="relative">
            <label htmlFor="issue-search" className="sr-only">
              Search issues
            </label>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input id="issue-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search rules, selectors, WCAG…" className="site-field py-2.5 pl-10 text-sm" />
          </div>

          <fieldset>
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">Severity</legend>
            <div className="flex flex-wrap gap-2">
              {SEVERITY_ORDER.map((s) => {
                const on = severities.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSeverities((x) => toggle(x, s))}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
                      on ? 'border-ink bg-ink text-paper-2' : 'border-veil/15 bg-paper-2 text-ink-2 hover:border-veil/30'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${SEVERITY_META[s].bg}`} aria-hidden="true" />
                    {SEVERITY_META[s].label}
                    <span className="tabular-nums opacity-70">{summary.rulesBySeverity[s]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">Category</legend>
            <ul className="space-y-0.5">
              {CATEGORIES.map((c) => {
                const n = summary.byCategory.find((x) => x.category === c)?.rules ?? 0;
                const on = category === c;
                return (
                  <li key={c}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={!n}
                      onClick={() => setCategory(on ? null : c)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal disabled:cursor-default disabled:opacity-40 ${
                        on ? 'bg-signal/10 font-semibold text-signal' : 'text-ink-2 hover:bg-veil/[0.04]'
                      }`}
                    >
                      {c}
                      <span className="tabular-nums text-xs">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">Conformance level</legend>
            <div className="space-y-1.5">
              {LEVELS.map((l) => (
                <label key={l.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-2">
                  <input type="checkbox" checked={levels.includes(l.key)} onChange={() => setLevels((x) => toggle(x, l.key))} className="h-4 w-4 accent-[#2563FF]" />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="issue-page" className="mb-2 block font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">
              Page
            </label>
            <select id="issue-page" value={pageId} onChange={(e) => setPageId(e.target.value)} className="site-field py-2.5 text-sm">
              <option value="">All pages ({current.pages.length})</option>
              {current.pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.path}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Results */}
        <section aria-labelledby="results-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-title" className="text-sm text-ink-2" aria-live="polite">
              <span className="font-semibold text-ink">{filtered.length}</span> {filtered.length === 1 ? 'rule' : 'rules'} ·{' '}
              <span className="font-semibold text-ink">{elementCount.toLocaleString()}</span> elements
            </h2>
            {filtersOn ? (
              <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-sm font-semibold text-signal hover:underline">
                <X size={14} aria-hidden="true" /> Clear filters
              </button>
            ) : null}
          </div>
          {filtered.length ? (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {filtered.map((g, i) => (
                  <IssueCard key={g.rule.id} group={g} pages={current.pages} pageId={pageId || undefined} defaultOpen={i === 0 && !filtersOn} />
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <EmptyState title="No issues match these filters" body="Try removing a filter or searching for something else." />
          )}
        </section>
      </div>
    </>
  );
};

export default Issues;
