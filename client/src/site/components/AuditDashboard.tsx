import React, { useId, useMemo, useState } from 'react';
import { CHART } from '../lib/chart-theme';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ScanHistoryItem, ScanResultDetail } from '../../services/api';
import type { ViolationData } from '../../components/ViolationCard';
import { ScoreRing } from './ScoreRing';
import {
  SCORE_METHOD,
  SEVERITIES,
  SEVERITY_META,
  SEVERITY_WEIGHT,
  Severity,
  asSeverity,
  issueTitle,
  summarise,
} from '../lib/score';

// Chart chrome for the dark glass surface
const GRID = CHART.grid;
const AXIS = CHART.axis;
const TICK = CHART.tick;
const SURFACE = CHART.surface;

interface TooltipPayload {
  name?: string;
  value?: number | string;
  payload?: Record<string, unknown>;
}
const GlassTooltip: React.FC<{ active?: boolean; payload?: TooltipPayload[]; label?: string; unit?: string }> = ({
  active,
  payload,
  label,
  unit = '',
}) => {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const title = (p.payload?.tooltipTitle as string) ?? label ?? p.name;
  return (
    <div className="rounded-xl border border-veil/10 bg-paper-2/95 px-3.5 py-2.5 text-sm shadow-2xl backdrop-blur-xl">
      <p className="max-w-[16rem] font-semibold text-ink">{title}</p>
      <p className="mt-0.5 font-mono text-[12px] text-ink-2 tabular-nums">
        {p.value}
        {unit}
      </p>
    </div>
  );
};

const Panel: React.FC<{ title: string; subtitle?: string; className?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  className = '',
  children,
}) => (
  <section className={`glass p-6 sm:p-7 ${className}`} aria-label={title}>
    <h3 className="text-base font-bold text-ink">{title}</h3>
    {subtitle && <p className="mt-1 text-sm text-ink-3">{subtitle}</p>}
    <div className="mt-6">{children}</div>
  </section>
);

function toCsv(rows: ViolationData[]): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Severity', 'Rule', 'Issue', 'WCAG', 'Level', 'Principle', 'Elements', 'Selector', 'How to fix', 'Reference'];
  const body = rows.map((v) =>
    [v.severity, v.ruleId, issueTitle(v), v.wcagCriterion, v.wcagLevel, v.principle, v.nodeCount, v.selector, v.remediation, v.helpUrl]
      .map(esc)
      .join(','),
  );
  return [head.map(esc).join(','), ...body].join('\r\n');
}

function downloadBlob(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const scoreFromCounts = (s: ScanHistoryItem) =>
  Math.max(
    0,
    100 -
      (s.criticalCount * SEVERITY_WEIGHT.critical +
        s.seriousCount * SEVERITY_WEIGHT.serious +
        s.moderateCount * SEVERITY_WEIGHT.moderate +
        s.minorCount * SEVERITY_WEIGHT.minor),
  );

const IssueItem: React.FC<{ v: ViolationData; index: number }> = ({ v, index }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelId = useId();
  const sev = SEVERITY_META[asSeverity(v.severity)];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(v.selector);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — selector remains visible to copy manually */
    }
  };

  return (
    <li className="glass overflow-hidden">
      <h4>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-veil/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-aqua sm:p-6"
        >
          <span className="mt-0.5 font-mono text-meta text-ink-3 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border border-veil/10 bg-veil/[0.04] px-2.5 py-0.5 text-[12px] font-semibold ${sev.text}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${sev.bg}`} aria-hidden="true" />
                {sev.label}
              </span>
              <span className="font-mono text-[12px] text-ink-3">
                WCAG {v.wcagCriterion}
                {v.wcagLevel ? ` · ${v.wcagLevel}` : ''}
              </span>
            </span>
            <span className="mt-2 block text-base font-semibold text-ink">{issueTitle(v)}</span>
            <span className="mt-1 block text-sm text-ink-3">
              {v.nodeCount} affected {v.nodeCount === 1 ? 'element' : 'elements'}
              {v.wcagCriterionName ? ` · ${v.wcagCriterionName}` : ''}
            </span>
          </span>
          <ChevronDown
            size={20}
            aria-hidden="true"
            className={`mt-1 flex-shrink-0 text-ink-3 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </h4>
      <div id={panelId} hidden={!open} className="border-t border-veil/[0.07] px-5 pb-6 pt-5 sm:px-6">
        <p className="font-mono text-[12px] text-ink-3">Rule: {v.ruleId}</p>
        {v.userImpact && (
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Who is affected: </span>
            {v.userImpact}
          </p>
        )}
        {v.remediation && (
          <div className="mt-4 rounded-xl border border-aqua/20 bg-aqua/[0.06] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-aqua">
              <Sparkles size={15} aria-hidden="true" /> How to fix
            </p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink">{v.remediation}</p>
          </div>
        )}
        {v.selector && (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="meta-label">Selector</p>
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-ink-2 hover:bg-veil/[0.06] hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
              >
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <code className="mt-2 block overflow-x-auto whitespace-pre rounded-lg bg-veil/[0.04] px-3 py-2.5 font-mono text-[12px] text-ink-2">
              {v.selector}
            </code>
          </div>
        )}
        {v.htmlSnippet && (
          <div className="mt-4">
            <p className="meta-label">Failing HTML</p>
            <code className="mt-2 block max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-veil/[0.04] px-3 py-2.5 font-mono text-[12px] text-sev-critical/90">
              {v.htmlSnippet}
            </code>
          </div>
        )}
        {v.suggestedFixSnippet && (
          <div className="mt-4">
            <p className="meta-label">Suggested fix</p>
            <code className="mt-2 block max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-veil/[0.04] px-3 py-2.5 font-mono text-[12px] text-verdict-pass">
              {v.suggestedFixSnippet}
            </code>
          </div>
        )}
        {v.helpUrl && (
          <a
            href={v.helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-signal-deep hover:text-ink"
          >
            Rule reference <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </li>
  );
};

interface AuditDashboardProps {
  result: ScanResultDetail;
  targetId: string;
  history: ScanHistoryItem[];
  onRescan: () => void;
}

export const AuditDashboard: React.FC<AuditDashboardProps> = ({ result, targetId, history, onRescan }) => {
  const summary = useMemo(() => summarise(result.violations), [result.violations]);
  const [filter, setFilter] = useState<Severity | 'all'>('all');
  const [query, setQuery] = useState('');
  const [pdfState, setPdfState] = useState<'idle' | 'working' | 'error'>('idle');

  const severityData = SEVERITIES.map((s) => ({
    key: s,
    name: SEVERITY_META[s].label,
    value: summary.bySeverity[s],
    color: SEVERITY_META[s].hex,
    tooltipTitle: `${SEVERITY_META[s].label} rules`,
  }));
  const principleData = summary.byPrinciple.map((p) => ({
    name: p.name,
    value: p.elements,
    tooltipTitle: `${p.name} · ${p.rules} ${p.rules === 1 ? 'rule' : 'rules'}`,
  }));
  const topIssues = [...summary.sorted]
    .sort((a, b) => b.nodeCount - a.nodeCount)
    .slice(0, 6)
    .map((v) => {
      const t = v.wcagCriterionName || issueTitle(v);
      return { name: t.length > 22 ? `${t.slice(0, 21)}…` : t, value: v.nodeCount, tooltipTitle: issueTitle(v) };
    });
  const trend = [...history]
    .filter((s) => !s.error || s.totalViolations > 0)
    .sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp))
    .slice(-12)
    .map((s) => ({
      name: new Date(s.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      value: scoreFromCounts(s),
      tooltipTitle: new Date(s.timestamp).toLocaleString(),
    }));

  const filtered = summary.sorted.filter((v) => {
    if (filter !== 'all' && asSeverity(v.severity) !== filter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return [issueTitle(v), v.description, v.ruleId, v.wcagCriterion, v.wcagCriterionName, v.selector].some((f) =>
      String(f ?? '').toLowerCase().includes(q),
    );
  });

  const host = (() => {
    try {
      return new URL(result.url).hostname.replace(/^www\./, '');
    } catch {
      return 'site';
    }
  })();

  const downloadPdf = async () => {
    setPdfState('working');
    try {
      const { downloadAuditReport } = await import('../lib/report-pdf');
      await downloadAuditReport(result);
      setPdfState('idle');
    } catch {
      setPdfState('error');
    }
  };

  const exportCsv = () =>
    downloadBlob(toCsv(summary.sorted), `accessiq-issues-${host}-${result.timestamp.slice(0, 10)}.csv`, 'text/csv;charset=utf-8');

  return (
    <div className="animate-fade-up">
      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button type="button" onClick={downloadPdf} disabled={pdfState === 'working'} className="site-btn-primary">
          {pdfState === 'working' ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
          <span>{pdfState === 'working' ? 'Building report…' : 'Download PDF report'}</span>
        </button>
        <button type="button" onClick={exportCsv} className="site-btn-secondary">
          <FileSpreadsheet size={18} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
        <button type="button" onClick={onRescan} className="site-btn-secondary">
          <RotateCcw size={17} aria-hidden="true" />
          <span>Re-scan</span>
        </button>
        <Link to={`/sites/${targetId}`} className="site-btn-secondary sm:ml-auto">
          <span>Open in dashboard</span>
          <ArrowRight size={17} className="btn-arrow" aria-hidden="true" />
        </Link>
      </div>
      {pdfState === 'error' && (
        <p role="alert" className="mt-3 text-sm font-medium text-verdict-fail">
          The PDF couldn’t be generated. Please try again.
        </p>
      )}

      {result.error && (
        <p className="glass mt-6 border-sev-moderate/30 px-5 py-4 text-sm text-ink">
          <span className="font-semibold text-sev-moderate">Partial scan: </span>
          {result.error}
        </p>
      )}

      {/* Overview */}
      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <section className="glass-strong relative overflow-hidden p-6 sm:p-8" aria-label="Score overview">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-aqua/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-8 sm:flex-row sm:items-center">
            <ScoreRing score={summary.score} size={176} />
            <div className="min-w-0">
              <p className="meta-label">Accessibility score</p>
              <p className="mt-2 font-display text-display-m font-extrabold text-ink">{summary.grade.label}</p>
              <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-ink-2">
                {summary.rulesFailed === 0
                  ? 'No automated failures detected. Confirm with a keyboard and screen reader walkthrough.'
                  : `${summary.rulesFailed} rules failed across ${summary.elements} elements. Start with the ${
                      summary.bySeverity.critical + summary.bySeverity.serious
                    } critical and serious issues.`}
              </p>
              <details className="mt-4 text-sm text-ink-3">
                <summary className="cursor-pointer font-medium text-ink-2 hover:text-ink">How is this calculated?</summary>
                <p className="mt-2 max-w-md leading-relaxed">{SCORE_METHOD}</p>
              </details>
            </div>
          </div>
        </section>

        <dl className="grid grid-cols-2 gap-4">
          {[
            { label: 'Rules failed', value: summary.rulesFailed },
            { label: 'Affected elements', value: summary.elements },
            { label: 'Critical + serious', value: summary.bySeverity.critical + summary.bySeverity.serious },
            { label: 'Scan time', value: `${(result.scanDurationMs / 1000).toFixed(1)}s` },
          ].map((s) => (
            <div key={s.label} className="glass flex flex-col justify-between p-5 sm:p-6">
              <dt className="meta-label">{s.label}</dt>
              <dd className="mt-4 font-display text-display-m font-extrabold text-ink tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Issues by severity" subtitle="Failed rules">
          <div className="flex items-center gap-6">
            <div className="relative h-40 w-40 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.rulesFailed ? severityData : [{ name: 'None', value: 1, color: CHART.empty }]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="68%"
                    outerRadius="100%"
                    paddingAngle={summary.rulesFailed ? 2 : 0}
                    cornerRadius={4}
                    stroke={SURFACE}
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {(summary.rulesFailed ? severityData : [{ color: CHART.empty }]).map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Pie>
                  {summary.rulesFailed > 0 && <Tooltip content={<GlassTooltip />} />}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
                <span className="font-display text-3xl font-extrabold text-ink tabular-nums">{summary.rulesFailed}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-3">rules</span>
              </div>
            </div>
            <ul className="flex-1 space-y-2.5">
              {severityData.map((d) => (
                <li key={d.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-ink-2">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: d.color }} aria-hidden="true" />
                    {d.name}
                  </span>
                  <span className="font-mono font-semibold text-ink tabular-nums">{d.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel title="Elements by WCAG principle" subtitle="Where on the page problems sit">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={principleData} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" allowDecimals={false} tick={TICK} axisLine={{ stroke: AXIS }} tickLine={false} />
                <YAxis type="category" dataKey="name" width={104} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<GlassTooltip unit=" elements" />} cursor={{ fill: CHART.cursor }} />
                <Bar dataKey="value" fill={CHART.primary} barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Most widespread issues" subtitle="Affected elements per rule">
          {topIssues.length === 0 ? (
            <p className="text-sm text-ink-3">Nothing to show — no failed rules.</p>
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topIssues} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke={GRID} />
                  <XAxis type="number" allowDecimals={false} tick={TICK} axisLine={{ stroke: AXIS }} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ ...TICK, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<GlassTooltip unit=" elements" />} cursor={{ fill: CHART.cursor }} />
                  <Bar dataKey="value" fill={CHART.primarySoft} barSize={12} radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {trend.length >= 2 && (
        <Panel title="Score over time" subtitle={`Last ${trend.length} scans of this site`} className="mt-4">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ left: -12, right: 16, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: AXIS }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip content={<GlassTooltip unit=" / 100" />} cursor={{ stroke: CHART.axis, strokeWidth: 1 }} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={CHART.primary}
                  strokeWidth={2}
                  dot={{ r: 4, fill: CHART.primary, stroke: SURFACE, strokeWidth: 2 }}
                  activeDot={{ r: 6, stroke: SURFACE, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}

      {/* Table view of chart data */}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink-2 hover:text-ink">Show chart data as a table</summary>
        <div className="glass mt-3 overflow-x-auto p-5">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Chart data</caption>
            <thead className="text-ink-3">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Group</th>
                <th scope="col" className="py-2 pr-4 font-medium">Failed rules</th>
                <th scope="col" className="py-2 font-medium">Affected elements</th>
              </tr>
            </thead>
            <tbody className="text-ink">
              {SEVERITIES.map((s) => (
                <tr key={s} className="border-t border-veil/[0.07]">
                  <th scope="row" className="py-2 pr-4 font-normal">{SEVERITY_META[s].label}</th>
                  <td className="py-2 pr-4 tabular-nums">{summary.bySeverity[s]}</td>
                  <td className="py-2 tabular-nums">{summary.elementsBySeverity[s]}</td>
                </tr>
              ))}
              {summary.byPrinciple.map((p) => (
                <tr key={p.name} className="border-t border-veil/[0.07]">
                  <th scope="row" className="py-2 pr-4 font-normal">{p.name}</th>
                  <td className="py-2 pr-4 tabular-nums">{p.rules}</td>
                  <td className="py-2 tabular-nums">{p.elements}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* Issue explorer */}
      <section className="mt-14" aria-labelledby="issues-title">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="issues-title" className="font-display text-display-s font-extrabold text-ink">
              All issues
            </h2>
            <p className="mt-1 text-sm text-ink-3">Most severe first. Open an issue for the fix, selector and failing HTML.</p>
          </div>
          <label className="relative block w-full lg:w-80">
            <span className="sr-only">Search issues</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rule, WCAG or selector"
              className="site-field pl-10"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by severity">
          {(['all', ...SEVERITIES] as const).map((s) => {
            const active = filter === s;
            const count = s === 'all' ? summary.rulesFailed : summary.bySeverity[s];
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(s)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua ${
                  active ? 'border-aqua/50 bg-aqua/10 text-ink' : 'border-veil/10 bg-veil/[0.03] text-ink-2 hover:text-ink'
                }`}
              >
                {s !== 'all' && <span className={`h-2 w-2 rounded-full ${SEVERITY_META[s].bg}`} aria-hidden="true" />}
                {s === 'all' ? 'All' : SEVERITY_META[s].label}
                <span className="font-mono text-[12px] text-ink-3 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'issue' : 'issues'} shown
        </p>

        {filtered.length === 0 ? (
          <div className="glass mt-6 p-10 text-center">
            <p className="font-semibold text-ink">{summary.rulesFailed === 0 ? 'No issues found.' : 'No issues match your filters.'}</p>
            {summary.rulesFailed > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
                className="mt-3 text-sm font-semibold text-signal-deep hover:text-ink"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ol className="mt-6 space-y-3">
            {filtered.map((v) => (
              <IssueItem key={v.id} v={v} index={summary.sorted.indexOf(v)} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
};

export default AuditDashboard;
