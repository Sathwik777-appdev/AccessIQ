import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SEVERITY_META, scoreToken } from '../lib/score';
import { SAMPLE_HISTORY } from '../../workspace/data/sample';
import { SEVERITY_ORDER, summariseScan } from '../../workspace/data/analyse';
import { ScoreRing } from './ScoreRing';

/** Landing-page preview of the workspace, built from the same sample data the workspace uses. */
const AnalyticsPreview: React.FC = () => {
  const scans = SAMPLE_HISTORY.map(summariseScan);
  const s = scans[scans.length - 1];
  const scan = SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1];
  const max = Math.max(...s.byCategory.map((c) => c.findings), 1);
  const pages = [...s.pageSummaries].sort((a, b) => a.score - b.score).slice(0, 4);
  return (
    <div className="relative">
      <figure className="panel overflow-hidden" aria-label="Preview of the AccessIQ workspace using sample data">
        <div className="flex items-center justify-between border-b border-veil/[0.07] px-5 py-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3">workspace / overview</span>
          <span className="rounded-full border border-violet/25 bg-violet/[0.08] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-violet">Sample data</span>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6">
          <div className="theme-navy navy-band flex items-center gap-4 rounded-2xl p-4">
            <ScoreRing score={s.score} size={92} label="Sample site score" />
            <div className="text-sm">
              <p className="font-display text-lg font-extrabold text-ink">Grade {s.grade.letter}</p>
              <p className="text-ink-2">{s.pages} pages</p>
              <p className="text-ink-2">{s.findings} issues</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {SEVERITY_ORDER.map((sev) => (
              <div key={sev} className="relative overflow-hidden rounded-xl border border-veil/[0.08] bg-paper-2/70 px-3 py-3">
                <span className={`absolute inset-x-0 top-0 h-[3px] ${SEVERITY_META[sev].bg}`} aria-hidden="true" />
                <p className="font-display text-xl font-extrabold tabular-nums text-ink">{s.bySeverity[sev]}</p>
                <p className="truncate text-[11px] text-ink-3">{SEVERITY_META[sev].label}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-veil/[0.08] bg-paper-2/70 p-4 sm:col-span-2">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-ink">Issues by category</p>
                <ul className="mt-3 space-y-2">
                  {s.byCategory.filter((c) => c.findings).sort((a, b) => b.findings - a.findings).slice(0, 5).map((c) => (
                    <li key={c.category} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-[12px]">
                      <span className="truncate text-ink-2">{c.category}</span>
                      <span className="h-1.5 rounded-full bg-veil/[0.06]">
                        <span className="block h-full rounded-full bg-signal-solid" style={{ width: `${(c.findings / max) * 100}%` }} />
                      </span>
                      <span className="text-right tabular-nums text-ink-3">{c.findings}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Score over {scans.length} scans</p>
                <svg viewBox="0 0 200 60" className="mt-3 h-16 w-full" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke="rgb(var(--signal-solid))"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    points={scans.map((x, i) => `${(i / (scans.length - 1)) * 196 + 2},${58 - (x.score / 100) * 54}`).join(' ')}
                  />
                </svg>
                <ul className="mt-2 space-y-1">
                  {pages.map((p) => (
                    <li key={p.page.id} className="flex items-center justify-between text-[12px]">
                      <span className="truncate font-mono text-ink-3">{p.page.path}</span>
                      <span className="flex items-center gap-1.5 font-semibold tabular-nums text-ink">
                        <span className="h-2 w-2 rounded-full" style={{ background: `rgb(var(--${scoreToken(p.score)}))` }} aria-hidden="true" />
                        {p.score}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-veil/[0.07] px-5 py-3 text-xs text-ink-3">
          <span>{scan.host} — a fictional store used for the sample workspace</span>
          <Link to="/app?data=sample" className="inline-flex items-center gap-1 font-semibold text-signal hover:underline">
            Open the workspace <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </figcaption>
      </figure>
    </div>
  );
};

export default AnalyticsPreview;
