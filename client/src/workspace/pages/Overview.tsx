import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Download, ScanLine } from 'lucide-react';
import { ScoreRing } from '../../site/components/ScoreRing';
import { SEVERITY_META, scoreToken } from '../../site/lib/score';
import { CHART } from '../../site/lib/chart-theme';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, SITE_SCORE_METHOD, summariseScan } from '../data/analyse';
import { STANDARD_LABEL } from '../data/rules';
import type { SiteScan } from '../data/types';
import { AnimatedNumber, ChartFigure, ChartTooltip, Delta, MotionSection, PageIntro, Panel, formatDate, plural } from '../components/ui';
import { LoadingState } from '../components/States';

const StatTile: React.FC<{ label: string; value: number; hint?: React.ReactNode; accent?: string }> = ({ label, value, hint, accent }) => (
  <div className="panel relative overflow-hidden p-5">
    {accent && <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: accent }} aria-hidden="true" />}
    <p className="text-[13px] font-medium text-ink-3">{label}</p>
    <p className="mt-2 font-display text-[2rem] font-extrabold leading-none tracking-[-0.03em] text-ink">
      <AnimatedNumber value={value} />
    </p>
    {hint && <p className="mt-2 text-xs text-ink-3">{hint}</p>}
  </div>
);

export const Overview: React.FC = () => {
  const { current, scans, load, loading } = useWorkspace();
  const [hostHistory, setHostHistory] = useState<SiteScan[]>([]);

  useEffect(() => {
    if (!current) return;
    const ids = scans.filter((s) => s.host === current.host).map((s) => s.id);
    Promise.all(ids.map(load)).then((list) =>
      setHostHistory((list.filter(Boolean) as SiteScan[]).sort((a, b) => a.startedAt.localeCompare(b.startedAt))),
    );
  }, [current, scans, load]);

  const summary = useMemo(() => (current ? summariseScan(current) : null), [current]);

  if (loading || !current || !summary) return <LoadingState label="Loading scan" />;

  const prevIndex = hostHistory.findIndex((s) => s.id === current.id) - 1;
  const previous = prevIndex >= 0 ? summariseScan(hostHistory[prevIndex]) : null;

  const severityData = SEVERITY_ORDER.map((s) => ({ key: s, label: SEVERITY_META[s].label, value: summary.bySeverity[s], fill: SEVERITY_META[s].hex }));
  const categoryData = summary.byCategory.filter((c) => c.findings).sort((a, b) => b.findings - a.findings).map((c) => ({ label: c.category, value: c.findings }));
  // scans on the same day are told apart by time
  const sameDay = new Set(hostHistory.map((s) => s.startedAt.slice(0, 10))).size < hostHistory.length;
  const trend = hostHistory.map((s) => {
    const sm = summariseScan(s);
    const label = sameDay
      ? new Date(s.startedAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : formatDate(s.startedAt);
    return { label, value: sm.score, issues: sm.findings, current: s.id === current.id };
  });
  const worstPages = [...summary.pageSummaries].sort((a, b) => a.score - b.score);

  return (
    <>
      <PageIntro
        eyebrow={`Scan overview · ${STANDARD_LABEL[current.config.standard]}`}
        title={current.host}
        lead={
          <>
            Scanned {formatDate(current.startedAt, true)} · {summary.pages} {summary.pages === 1 ? 'page' : 'pages'} ·{' '}
            {current.config.viewport} viewport{current.config.includeBestPractices ? ' · best practices included' : ''}
          </>
        }
        actions={
          <>
            <Link to="/app/reports" className="site-btn-secondary min-h-[42px] px-4 text-sm">
              <Download size={16} aria-hidden="true" /> Report
            </Link>
            <Link to="/app/scan" className="site-btn-primary min-h-[42px] px-4 text-sm">
              <ScanLine size={16} aria-hidden="true" /> New scan
            </Link>
          </>
        }
      />

      {/* Score + KPIs */}
      <MotionSection className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,2fr)]">
        <section aria-labelledby="score-title" className="theme-navy navy-band relative overflow-hidden rounded-2xl p-6 shadow-[0_30px_60px_-30px_rgba(7,19,48,0.8)]">
          <h2 id="score-title" className="font-mono text-meta uppercase text-ink-2">
            Accessibility score
          </h2>
          <div className="mt-5 flex items-center gap-6">
            <ScoreRing score={summary.score} size={148} label="Site accessibility score" />
            <div>
              <p className="font-display text-2xl font-extrabold text-ink">
                Grade {summary.grade.letter} <span className="text-ink-2">· {summary.grade.label}</span>
              </p>
              {previous && (
                <p className="mt-2 text-sm text-ink-2">
                  <Delta value={summary.score - previous.score} /> since previous scan
                </p>
              )}
              <p className="mt-3 text-sm text-ink-2">
                {plural(summary.rulesFailed, 'rule')} failed across {plural(summary.elementsTested, 'element')} tested
              </p>
            </div>
          </div>
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer font-semibold text-aqua hover:underline">How is this calculated?</summary>
            <p className="mt-2 leading-relaxed text-ink-2">{SITE_SCORE_METHOD}</p>
          </details>
        </section>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatTile label="Pages scanned" value={summary.pages} hint={current.config.scope === 'site' ? `Depth ≤ ${current.config.maxDepth}` : 'Single page'} />
          <StatTile
            label="Total issues"
            value={summary.findings}
            hint={previous ? <><Delta value={summary.findings - previous.findings} invert /> vs previous</> : `${summary.rulesFailed} distinct rules`}
          />
          {SEVERITY_ORDER.map((s) => (
            <StatTile
              key={s}
              label={`${SEVERITY_META[s].label} issues`}
              value={summary.bySeverity[s]}
              accent={`rgb(var(--sev-${s}))`}
              hint={`${summary.rulesBySeverity[s]} ${summary.rulesBySeverity[s] === 1 ? 'rule' : 'rules'}`}
            />
          ))}
        </div>
      </MotionSection>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <MotionSection delay={0.05}>
          <Panel title="Severity distribution" description="Affected elements by axe-core impact level">
            <ChartFigure
              label={`Severity distribution: ${severityData.map((d) => `${d.label} ${d.value}`).join(', ')}`}
              table={{ head: ['Severity', 'Elements', 'Rules'], rows: severityData.map((d) => [d.label, d.value, summary.rulesBySeverity[d.key]]) }}
            >
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <div className="h-52 w-52 flex-shrink-0">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={summary.findings ? severityData : [{ label: 'None', value: 1, fill: CHART.empty }]} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="100%" paddingAngle={summary.findings ? 2 : 0} stroke={CHART.surface} strokeWidth={2} isAnimationActive={false}>
                        {(summary.findings ? severityData : [{ fill: CHART.empty }]).map((d, i) => (
                          <Cell key={i} fill={d.fill} />
                        ))}
                      </Pie>
                      {summary.findings > 0 && <Tooltip content={<ChartTooltip unit=" elements" />} />}
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-full space-y-3">
                  {severityData.map((d) => (
                    <li key={d.key} className="flex items-center gap-3 text-sm">
                      <span className="h-3 w-3 flex-shrink-0 rounded-[4px]" style={{ background: d.fill }} aria-hidden="true" />
                      <span className="font-medium text-ink">{d.label}</span>
                      <span className="ml-auto tabular-nums text-ink-2">{d.value.toLocaleString()}</span>
                      <span className="w-12 text-right tabular-nums text-ink-3">{summary.findings ? Math.round((d.value / summary.findings) * 100) : 0}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ChartFigure>
          </Panel>
        </MotionSection>

        <MotionSection delay={0.1}>
          <Panel title="Issues by category" description="Affected elements, grouped by the kind of barrier">
            <ChartFigure
              label={`Issues by category: ${categoryData.map((d) => `${d.label} ${d.value}`).join(', ')}`}
              table={{ head: ['Category', 'Elements'], rows: categoryData.map((d) => [d.label, d.value]) }}
            >
              <div style={{ height: Math.max(160, categoryData.length * 34) }}>
                <ResponsiveContainer>
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <CartesianGrid horizontal={false} stroke={CHART.grid} />
                    <XAxis type="number" allowDecimals={false} tick={CHART.tick} axisLine={{ stroke: CHART.axis }} tickLine={false} />
                    <YAxis type="category" dataKey="label" width={150} tick={{ ...CHART.tick, fill: '#374666' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip unit=" elements" />} cursor={{ fill: CHART.cursor }} />
                    <Bar dataKey="value" fill={CHART.primary} barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFigure>
          </Panel>
        </MotionSection>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <MotionSection delay={0.05}>
          <Panel
            title="Score over time"
            description={`${trend.length} ${trend.length === 1 ? 'scan' : 'scans'} of ${current.host}`}
            action={
              <Link to="/app/history" className="inline-flex items-center gap-1 text-sm font-semibold text-signal hover:underline">
                Compare <ArrowRight size={14} aria-hidden="true" />
              </Link>
            }
          >
            {trend.length < 2 ? (
              <p className="rounded-xl bg-veil/[0.03] px-4 py-10 text-center text-sm text-ink-3">Run another scan of this site to see the trend.</p>
            ) : (
              <ChartFigure
                label={`Score over time: ${trend.map((t) => `${t.label} ${t.value}`).join(', ')}`}
                table={{ head: ['Scan', 'Score', 'Issues'], rows: trend.map((t) => [t.label, t.value, t.issues]) }}
              >
                <div className="h-60">
                  <ResponsiveContainer>
                    <LineChart data={trend} margin={{ left: -16, right: 16, top: 8 }}>
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="label" tick={CHART.tick} axisLine={{ stroke: CHART.axis }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={CHART.tick} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip unit=" / 100" />} cursor={{ stroke: CHART.axis, strokeWidth: 1 }} />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke={CHART.primary}
                        strokeWidth={2}
                        isAnimationActive={false}
                        dot={(p: { cx?: number; cy?: number; payload?: { current: boolean }; index?: number }) => (
                          <circle key={p.index} cx={p.cx} cy={p.cy} r={p.payload?.current ? 6 : 4} fill={p.payload?.current ? CHART.primary : CHART.surface} stroke={CHART.primary} strokeWidth={2} />
                        )}
                        activeDot={{ r: 6, stroke: CHART.surface, strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartFigure>
            )}
          </Panel>
        </MotionSection>

        <MotionSection delay={0.1}>
          <Panel title="WCAG principles" description="Elements affected, by POUR principle">
            <ul className="space-y-4">
              {summary.byPrinciple.map((p) => {
                const max = Math.max(1, ...summary.byPrinciple.map((x) => x.findings));
                return (
                  <li key={p.principle}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-ink">{p.principle}</span>
                      <span className="tabular-nums text-ink-2">{p.findings.toLocaleString()}</span>
                    </div>
                    <div className="relative mt-1.5 h-2 overflow-hidden rounded-full bg-veil/[0.06]">
                      <div className={`h-full rounded-full ${p.principle === 'Best practice' ? 'bg-ink-3' : 'bg-signal-solid'}`} style={{ width: `${(p.findings / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </MotionSection>
      </div>

      <MotionSection delay={0.05} className="mt-4">
        <Panel
          title="Page scores"
          description="Lowest-scoring pages first"
          action={
            <Link to="/app/pages" className="inline-flex items-center gap-1 text-sm font-semibold text-signal hover:underline">
              All pages <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          <ul className="grid gap-x-10 gap-y-1 md:grid-cols-2">
            {worstPages.slice(0, 10).map((p) => (
              <li key={p.page.id}>
                <Link to={`/app/pages/${p.page.id}`} className="group grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] items-center gap-4 rounded-lg px-2 py-2.5 transition-colors hover:bg-veil/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink group-hover:text-signal">{p.page.title}</span>
                    <span className="block truncate font-mono text-xs text-ink-3">{p.page.path}</span>
                  </span>
                  <span className="relative h-1.5 overflow-hidden rounded-full bg-veil/[0.06]" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${p.score}%`, background: `rgb(var(--${scoreToken(p.score)}))` }} />
                  </span>
                  <span className="text-right font-display text-base font-bold tabular-nums text-ink">{p.score}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </MotionSection>
    </>
  );
};

export default Overview;
