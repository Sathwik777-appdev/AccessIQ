import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { SEVERITY_META, scoreToken } from '../../site/lib/score';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, summariseScan, type PageSummary } from '../data/analyse';
import { PageIntro, plural } from '../components/ui';
import { EmptyState, LoadingState } from '../components/States';

type SortKey = 'score' | 'findings' | 'path' | 'critical';

export const ScorePill: React.FC<{ score: number }> = ({ score }) => (
  <span className="inline-flex min-w-[3rem] items-center justify-center rounded-lg px-2 py-1 font-display text-sm font-bold tabular-nums" style={{ color: `rgb(var(--${scoreToken(score)}))`, background: `rgb(var(--${scoreToken(score)}) / 0.1)` }}>
    {score}
  </span>
);

export const Pages: React.FC = () => {
  const { current, loading } = useWorkspace();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: 1 });
  const summary = useMemo(() => (current ? summariseScan(current) : null), [current]);

  const rows = useMemo(() => {
    if (!summary) return [];
    const q = query.trim().toLowerCase();
    const value = (p: PageSummary) =>
      sort.key === 'score' ? p.score : sort.key === 'findings' ? p.findings : sort.key === 'critical' ? p.bySeverity.critical : p.page.path;
    return summary.pageSummaries
      .filter((p) => !q || `${p.page.path} ${p.page.title}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const x = value(a);
        const y = value(b);
        return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * sort.dir;
      });
  }, [summary, query, sort]);

  if (loading || !current || !summary) return <LoadingState label="Loading pages" />;

  const Th: React.FC<{ k: SortKey; children: React.ReactNode; className?: string }> = ({ k, children, className = '' }) => {
    const active = sort.key === k;
    return (
      <th scope="col" aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className={`px-4 py-3 font-semibold ${className}`}>
        <button
          type="button"
          onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? ((s.dir * -1) as 1 | -1) : k === 'path' || k === 'score' ? 1 : -1 }))}
          className={`inline-flex items-center gap-1 rounded hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal ${active ? 'text-ink' : ''}`}
        >
          {children}
          {active && (sort.dir === 1 ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
        </button>
      </th>
    );
  };

  return (
    <>
      <PageIntro eyebrow="Pages" title={`${plural(summary.pages, 'page')} scanned`} lead="Accessibility score and issue counts for every page in this scan. Open a page for its full analysis." />

      <div className="relative panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-veil/[0.07] p-4">
          <div className="relative w-full max-w-sm">
            <label htmlFor="page-search" className="sr-only">
              Filter pages
            </label>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input id="page-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by path or title" className="site-field py-2.5 pl-10 text-sm" />
          </div>
          <p className="ml-auto text-sm text-ink-3" aria-live="polite">
            {rows.length} of {summary.pages}
          </p>
        </div>
        {rows.length ? (
          <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Pages table">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <caption className="sr-only">Pages in this scan, with score and issue counts by severity</caption>
              <thead className="border-b border-veil/[0.07] bg-veil/[0.02] text-xs uppercase tracking-wide text-ink-3">
                <tr>
                  <Th k="path">Page</Th>
                  <Th k="score">Score</Th>
                  <Th k="findings">Issues</Th>
                  <Th k="critical">Critical</Th>
                  {SEVERITY_ORDER.slice(1).map((s) => (
                    <th key={s} scope="col" className="px-4 py-3 font-semibold">
                      {SEVERITY_META[s].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.page.id} className="border-b border-veil/[0.05] transition-colors last:border-0 hover:bg-veil/[0.02]">
                    <th scope="row" className="max-w-[22rem] px-4 py-3 font-normal">
                      <Link to={`/app/pages/${p.page.id}`} className="group block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-signal">
                        <span className="block truncate font-medium text-ink group-hover:text-signal">{p.page.title}</span>
                        <span className="block truncate font-mono text-xs text-ink-3">{p.page.path}</span>
                      </Link>
                    </th>
                    <td className="px-4 py-3">
                      <ScorePill score={p.score} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">{p.findings}</td>
                    {SEVERITY_ORDER.map((s) => (
                      <td key={s} className="px-4 py-3 tabular-nums text-ink-2">
                        {p.bySeverity[s] || <span className="text-ink-3">–</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6">
            <EmptyState title="No pages match" body="Try a different path or title." />
          </div>
        )}
      </div>
    </>
  );
};

export default Pages;
