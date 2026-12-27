import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, GitCompare } from 'lucide-react';
import { SEVERITY_META } from '../../site/lib/score';
import { useWorkspace } from '../data/WorkspaceContext';
import { SEVERITY_ORDER, compareScans, summariseScan, type ChangeStatus } from '../data/analyse';
import type { SiteScan } from '../data/types';
import { Delta, PageIntro, Panel, SampleBadge, SeverityBadge, formatDate } from '../components/ui';
import { EmptyState, LoadingState } from '../components/States';
import { ScorePill } from './Pages';

const STATUS_META: Record<ChangeStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-verdict-fail/10 text-verdict-fail' },
  regressed: { label: 'Worse', cls: 'bg-sev-serious/10 text-ink' },
  unchanged: { label: 'Unchanged', cls: 'bg-veil/[0.06] text-ink-2' },
  improved: { label: 'Improved', cls: 'bg-signal/10 text-signal' },
  resolved: { label: 'Resolved', cls: 'bg-verdict-pass/10 text-verdict-pass' },
};

const Comparison: React.FC<{ a: SiteScan; b: SiteScan }> = ({ a, b }) => {
  const c = useMemo(() => compareScans(a, b), [a, b]);
  const pageRows = c.pages.filter((p) => p.before !== p.after).sort((x, y) => (y.after ?? 0) - (y.before ?? 0) - ((x.after ?? 0) - (x.before ?? 0)));
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
      <section aria-labelledby="cmp-title" className="theme-navy navy-band rounded-2xl p-6 sm:p-8">
        <h2 id="cmp-title" className="font-mono text-meta uppercase text-ink-2">
          Comparison · {formatDate(a.startedAt)} → {formatDate(b.startedAt)}
        </h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="text-sm text-ink-3">Score</p>
            <p className="mt-1 font-display text-4xl font-extrabold text-ink">
              {c.before.score} <span className="text-ink-3">→</span> {c.after.score}
            </p>
            <p className="mt-1 text-sm">
              <Delta value={c.after.score - c.before.score} /> <span className="text-ink-2">points</span>
            </p>
          </div>
          <div>
            <p className="text-sm text-ink-3">Failing elements</p>
            <p className="mt-1 font-display text-4xl font-extrabold text-ink">
              {c.before.findings} <span className="text-ink-3">→</span> {c.after.findings}
            </p>
            <p className="mt-1 text-sm">
              <Delta value={c.after.findings - c.before.findings} invert />
            </p>
          </div>
          <div>
            <p className="text-sm text-ink-3">Rules</p>
            <p className="mt-2 flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-verdict-pass/15 px-2.5 py-1 font-semibold text-verdict-pass">{c.counts.resolved} resolved</span>
              <span className="rounded-full bg-verdict-fail/15 px-2.5 py-1 font-semibold text-verdict-fail">{c.counts.new} new</span>
              <span className="rounded-full bg-veil/10 px-2.5 py-1 font-semibold text-ink-2">{c.counts.improved + c.counts.regressed + c.counts.unchanged} remaining</span>
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Panel title="By severity" description="Failing elements, before → after">
          <ul className="space-y-3">
            {SEVERITY_ORDER.map((s) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <SeverityBadge severity={s} />
                <span className="ml-auto tabular-nums text-ink-2">
                  {c.before.bySeverity[s]} → <span className="font-semibold text-ink">{c.after.bySeverity[s]}</span>
                </span>
                <span className="w-14 text-right">
                  <Delta value={c.after.bySeverity[s] - c.before.bySeverity[s]} invert />
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Page score changes" description={pageRows.length ? `${pageRows.length} pages changed` : 'No page scores changed'}>
          <ul className="relative max-h-72 space-y-1 overflow-y-auto pr-1">
            {pageRows.map((p) => (
              <li key={p.path} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink-2">{p.path}</span>
                <span className="tabular-nums text-ink-3">{p.before ?? '—'} →</span>
                <span className="w-8 text-right font-semibold tabular-nums text-ink">{p.after ?? '—'}</span>
                <span className="w-12 text-right">{p.before !== null && p.after !== null ? <Delta value={p.after - p.before} /> : <span className="text-xs text-ink-3">{p.after === null ? 'removed' : 'new'}</span>}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Rule changes">
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Rule changes table">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-veil/[0.07] text-xs uppercase tracking-wide text-ink-3">
              <tr>
                <th scope="col" className="py-2 pr-4 font-semibold">Rule</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Severity</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Status</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">Before</th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">After</th>
              </tr>
            </thead>
            <tbody>
              {c.rules.map((r) => (
                <tr key={r.rule.id} className="border-b border-veil/[0.05] last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-medium text-ink">
                    {r.rule.title}
                    <span className="block font-mono text-xs font-normal text-ink-3">{r.rule.id}</span>
                  </th>
                  <td className="py-2.5 pr-4">
                    <SeverityBadge severity={r.rule.severity} />
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_META[r.status].cls}`}>{STATUS_META[r.status].label}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-ink-2">{r.before}</td>
                  <td className="py-2.5 pr-4 text-right font-semibold tabular-nums text-ink">{r.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </motion.div>
  );
};

export const History: React.FC = () => {
  const { scans, load, select, current } = useWorkspace();
  const navigate = useNavigate();
  const [full, setFull] = useState<SiteScan[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    Promise.all(scans.map((s) => load(s.id))).then((xs) => setFull(xs.filter(Boolean) as SiteScan[]));
  }, [scans, load]);

  const hosts = useMemo(() => [...new Set(scans.map((s) => s.host))], [scans]);
  const [host, setHost] = useState<string>('');
  const activeHost = host || current?.host || hosts[0] || '';

  // default comparison: the two most recent scans of the host
  const list = useMemo(() => (full ?? []).filter((s) => s.host === activeHost).sort((x, y) => y.startedAt.localeCompare(x.startedAt)), [full, activeHost]);
  useEffect(() => {
    setPicked(list.length >= 2 ? [list[1].id, list[0].id] : []);
  }, [list]);

  if (!full) return <LoadingState label="Loading history" />;

  const pair = picked.length === 2 ? (picked.map((id) => list.find((s) => s.id === id)!).filter(Boolean).sort((x, y) => x.startedAt.localeCompare(y.startedAt)) as SiteScan[]) : [];

  const togglePick = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));

  return (
    <>
      <PageIntro
        eyebrow="Scan history"
        title="Track progress over time"
        lead="Every scan of a site, with its score and issue counts. Pick any two to compare what was resolved, what’s new and which pages changed."
        actions={
          hosts.length > 1 ? (
            <label className="flex items-center gap-2 text-sm text-ink-2">
              Site
              <select value={activeHost} onChange={(e) => setHost(e.target.value)} className="site-field w-auto py-2 text-sm">
                {hosts.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </label>
          ) : undefined
        }
      />

      {!list.length ? (
        <EmptyState title="No scans yet" action={{ to: '/app/scan', label: 'Run a scan' }} />
      ) : (
        <>
          <Panel
            title={`${list.length} ${list.length === 1 ? 'scan' : 'scans'} of ${activeHost}`}
            description="Select two scans to compare"
            action={list.some((s) => s.source === 'sample') ? <SampleBadge /> : undefined}
            className="mb-6"
          >
            <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Scan history table">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <caption className="sr-only">Scans of {activeHost}, newest first, with changes against the scan before</caption>
                <thead className="border-b border-veil/[0.07] text-xs uppercase tracking-wide text-ink-3">
                  <tr>
                    <th scope="col" className="w-10 py-2 pr-2 font-semibold">
                      <span className="sr-only">Compare</span>
                    </th>
                    <th scope="col" className="py-2 pr-4 font-semibold">Date</th>
                    <th scope="col" className="py-2 pr-4 font-semibold">Pages</th>
                    <th scope="col" className="py-2 pr-4 font-semibold">Score</th>
                    <th scope="col" className="py-2 pr-4 font-semibold">Issues</th>
                    {SEVERITY_ORDER.map((s) => (
                      <th key={s} scope="col" className="py-2 pr-4 font-semibold">
                        {SEVERITY_META[s].label}
                      </th>
                    ))}
                    <th scope="col" className="py-2 font-semibold">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s, i) => {
                    const sm = summariseScan(s);
                    const prev = list[i + 1] ? summariseScan(list[i + 1]) : null;
                    const checked = picked.includes(s.id);
                    return (
                      <tr key={s.id} className={`border-b border-veil/[0.05] last:border-0 ${checked ? 'bg-signal/[0.04]' : ''}`}>
                        <td className="py-3 pr-2">
                          <input type="checkbox" checked={checked} onChange={() => togglePick(s.id)} aria-label={`Compare scan from ${formatDate(s.startedAt, true)}`} className="h-4 w-4 accent-[#2563FF]" />
                        </td>
                        <th scope="row" className="py-3 pr-4 font-medium text-ink">
                          {formatDate(s.startedAt, true)}
                          {s.id === current?.id && <span className="ml-2 rounded bg-veil/[0.06] px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">Viewing</span>}
                        </th>
                        <td className="py-3 pr-4 tabular-nums text-ink-2">{sm.pages}</td>
                        <td className="py-3 pr-4">
                          <span className="flex items-center gap-2">
                            <ScorePill score={sm.score} />
                            {prev && <Delta value={sm.score - prev.score} />}
                          </span>
                        </td>
                        <td className="py-3 pr-4 tabular-nums text-ink">
                          {sm.findings} {prev && <span className="ml-1 text-xs"><Delta value={sm.findings - prev.findings} invert /></span>}
                        </td>
                        {SEVERITY_ORDER.map((sev) => (
                          <td key={sev} className="py-3 pr-4 tabular-nums text-ink-2">
                            {sm.bySeverity[sev]}
                          </td>
                        ))}
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              select(s.id);
                              navigate('/app');
                            }}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-signal hover:underline"
                          >
                            Open <ArrowRight size={14} aria-hidden="true" />
                            <span className="sr-only">scan from {formatDate(s.startedAt)}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <AnimatePresence mode="wait">
            {pair.length === 2 ? (
              <Comparison key={pair.map((p) => p.id).join()} a={pair[0]} b={pair[1]} />
            ) : (
              <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel flex items-center gap-3 p-5 text-sm text-ink-2">
                <GitCompare size={18} className="text-signal" aria-hidden="true" />
                {list.length < 2 ? 'Run this site again to compare two scans.' : 'Select two scans in the table to compare them.'}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </>
  );
};

export default History;
