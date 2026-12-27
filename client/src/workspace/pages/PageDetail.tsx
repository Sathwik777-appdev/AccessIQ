import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { ScoreRing } from '../../site/components/ScoreRing';
import { SEVERITY_META } from '../../site/lib/score';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, groupByRule, summarisePage } from '../data/analyse';
import { IssueCard } from '../components/IssueCard';
import { MotionSection, PageIntro, Panel, SeverityBadge } from '../components/ui';
import { EmptyState, LoadingState } from '../components/States';

export const PageDetail: React.FC = () => {
  const { pageId } = useParams();
  const { current, loading } = useWorkspace();
  const page = current?.pages.find((p) => p.id === pageId);
  const data = useMemo(() => {
    if (!current || !page) return null;
    return { summary: summarisePage(current, page), groups: groupByRule(current.findings.filter((f) => f.pageId === page.id)) };
  }, [current, page]);

  if (loading || !current) return <LoadingState label="Loading page" />;
  if (!page || !data) return <EmptyState title="Page not found in this scan" body="It may belong to a different scan. Pick another page from the list." action={{ to: '/app/pages', label: 'All pages' }} />;

  const { summary, groups } = data;
  const total = Math.max(1, summary.findings);

  return (
    <>
      <Link to="/app/pages" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-signal">
        <ArrowLeft size={16} aria-hidden="true" /> All pages
      </Link>
      <PageIntro
        eyebrow={`Page analysis · depth ${page.depth}`}
        title={page.title}
        lead={
          <a href={page.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all font-mono text-sm text-signal hover:underline">
            {page.url} <ExternalLink size={13} aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        }
      />

      <MotionSection className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section aria-label="Page score" className="theme-navy navy-band flex items-center gap-6 rounded-2xl p-6 shadow-[0_30px_60px_-30px_rgba(7,19,48,0.8)]">
          <ScoreRing score={summary.score} size={132} label="Page accessibility score" />
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-ink-3">Rules failed</dt>
              <dd className="font-display text-xl font-extrabold text-ink">{summary.rulesFailed}</dd>
            </div>
            <div>
              <dt className="text-ink-3">Elements tested</dt>
              <dd className="font-semibold tabular-nums text-ink">{page.elementsTested.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-ink-3">Load time</dt>
              <dd className="font-semibold tabular-nums text-ink">{(page.loadMs / 1000).toFixed(1)} s</dd>
            </div>
          </dl>
        </section>
        <Panel title={`${summary.findings} issues on this page`} description="Affected elements by severity">
          <div className="relative flex h-3 overflow-hidden rounded-full bg-veil/[0.06]" role="img" aria-label={SEVERITY_ORDER.map((s) => `${SEVERITY_META[s].label} ${summary.bySeverity[s]}`).join(', ')}>
            {SEVERITY_ORDER.map((s) =>
              summary.bySeverity[s] ? <span key={s} className={`${SEVERITY_META[s].bg} border-r-2 border-paper-2 last:border-0`} style={{ width: `${(summary.bySeverity[s] / total) * 100}%` }} /> : null,
            )}
          </div>
          <ul className="mt-5 flex flex-wrap gap-2">
            {SEVERITY_ORDER.map((s) => (
              <li key={s}>
                <SeverityBadge severity={s} count={summary.bySeverity[s]} />
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm leading-relaxed text-ink-2">
            {summary.rulesFailed === 0
              ? 'No automated failures on this page. Manual checks — keyboard flow, screen reader output and content clarity — are still needed.'
              : `Start with the ${groups.filter((g) => g.rule.severity === 'critical').length || 'highest-impact'} critical ${groups.filter((g) => g.rule.severity === 'critical').length === 1 ? 'rule' : 'rules'}: they block people from using the page at all. Each issue below lists the failing elements and a suggested correction.`}
          </p>
        </Panel>
      </MotionSection>

      <section aria-labelledby="page-issues" className="mt-8">
        <h2 id="page-issues" className="mb-4 font-display text-xl font-bold text-ink">
          Issues identified
        </h2>
        {groups.length ? (
          <ul className="space-y-3">
            {groups.map((g, i) => (
              <IssueCard key={g.rule.id} group={g} pages={current.pages} pageId={page.id} defaultOpen={i === 0} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No automated issues found" body="Automated testing can’t detect every WCAG issue, so review this page manually too." />
        )}
      </section>
    </>
  );
};

export default PageDetail;
