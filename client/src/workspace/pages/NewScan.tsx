import React, { useEffect, useId, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, CheckCircle2, Circle, FileStack, Globe, Info, Loader2, Monitor, Radio, Smartphone, Square, X, XCircle } from 'lucide-react';
import { normaliseScanUrl } from '../../site/lib/url';
import { useWorkspace } from '../data/WorkspaceContext';
import { STANDARD_LABEL } from '../data/rules';
import type { ScanConfig, ScanPhase, SiteScan, Standard } from '../data/types';
import type { ScanHandle } from '../data/service';
import { AnimatedNumber, PageIntro, Panel, SampleBadge, plural } from '../components/ui';

type PageRow = { url: string; path: string; depth: number; state: 'queued' | 'scanning' | 'done' | 'error'; issues?: number; error?: string };

const PHASES: { key: ScanPhase; label: string }[] = [
  { key: 'queued', label: 'Queued' },
  { key: 'discovering', label: 'Discovering pages' },
  { key: 'scanning', label: 'Scanning pages' },
  { key: 'complete', label: 'Complete' },
];

const Segmented = <T extends string>({
  legend,
  value,
  onChange,
  options,
}: {
  legend: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string; icon?: React.ElementType }[];
}) => {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      <div className={`grid gap-2 ${options.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {options.map((o) => {
          const Icon = o.icon;
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-[border-color,background-color,box-shadow] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal ${
                checked ? 'border-signal/60 bg-signal/[0.06] shadow-[0_0_0_3px_rgba(37,99,255,0.08)]' : 'border-veil/10 bg-paper-2 hover:border-veil/25'
              }`}
            >
              <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
              {Icon && <Icon size={18} className={checked ? 'mt-0.5 text-signal' : 'mt-0.5 text-ink-3'} aria-hidden="true" />}
              <span>
                <span className="block text-sm font-semibold text-ink">{o.label}</span>
                {o.hint && <span className="mt-0.5 block text-xs text-ink-3">{o.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export const NewScan: React.FC = () => {
  const { service, refresh, select, mode } = useWorkspace();
  const isLive = mode === 'live';
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [url, setUrl] = useState(params.get('url') ?? '');
  const [error, setError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [config, setConfig] = useState<Omit<ScanConfig, 'url'>>({
    scope: 'site',
    maxPages: 12,
    maxDepth: 2,
    standard: 'wcag22aa',
    viewport: 'desktop',
    includeBestPractices: true,
  });

  const [phase, setPhase] = useState<ScanPhase | null>(null);
  const [rows, setRows] = useState<PageRow[]>([]);
  const [result, setResult] = useState<SiteScan | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const handle = useRef<ScanHandle | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(0);
  const urlId = useId();

  // stop a running scan when leaving the page or switching between live and sample data
  useEffect(() => () => handle.current?.cancel(), [service]);

  useEffect(() => {
    if (phase !== 'queued' && phase !== 'discovering' && phase !== 'scanning') return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 250);
    return () => window.clearInterval(t);
  }, [phase]);

  const running = phase === 'queued' || phase === 'discovering' || phase === 'scanning';

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    const n = normaliseScanUrl(url);
    if ('error' in n) {
      setError(n.error);
      return;
    }
    setError(null);
    setScanError(null);
    setRows([]);
    setResult(null);
    setElapsed(0);
    startedRef.current = Date.now();
    requestAnimationFrame(() => statusRef.current?.focus());
    handle.current = service.startScan({ ...config, url: n.url }, (ev) => {
      switch (ev.type) {
        case 'phase':
          setPhase(ev.phase);
          break;
        case 'discovered':
          setRows((r) => [...r, { url: ev.url, path: ev.path, depth: ev.depth, state: 'queued' }]);
          break;
        case 'page-start':
          setRows((r) => r.map((x) => (x.url === ev.url ? { ...x, state: 'scanning' } : x)));
          break;
        case 'page-done':
          setRows((r) => r.map((x) => (x.url === ev.url ? { ...x, state: 'done', issues: ev.issues } : x)));
          break;
        case 'page-error':
          setRows((r) => r.map((x) => (x.url === ev.url ? { ...x, state: 'error', error: ev.message } : x)));
          break;
        case 'complete':
          setResult(ev.scan);
          void refresh();
          break;
        case 'error':
          setPhase('failed');
          setScanError(ev.message);
          break;
      }
    });
  };

  const done = rows.filter((r) => r.state === 'done').length;
  const finished = rows.filter((r) => r.state === 'done' || r.state === 'error').length;
  const issues = rows.reduce((s, r) => s + (r.issues ?? 0), 0);
  const pct = rows.length ? Math.round((finished / Math.max(rows.length, 1)) * 100) : 0;
  const phaseIndex = phase ? PHASES.findIndex((p) => p.key === phase) : -1;

  return (
    <>
      <PageIntro
        eyebrow="New scan"
        title="Scan a website"
        lead="Choose what to scan and which standard to test against. AccessIQ discovers same-site pages, renders each one in a real browser and runs the axe-core engine."
      />

      {isLive ? (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-signal/20 bg-signal/[0.04] p-4 text-sm text-ink-2">
          <Radio size={18} className="mt-0.5 flex-shrink-0 text-verdict-pass" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-ink">Live scan.</strong> Pages are rendered in headless Chromium on the AccessIQ server and audited with axe-core.
            Each page takes roughly 5–20 seconds, and the finished scan is saved to your account. Only scan sites you own or have permission to test.
          </p>
        </div>
      ) : (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-violet/20 bg-violet/[0.05] p-4 text-sm text-ink-2">
          <Info size={18} className="mt-0.5 flex-shrink-0 text-violet" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-ink">This is a simulated scan.</strong> You’re in sample mode, so the progress and results below are generated
            sample data, not findings from the site you enter. Switch to <strong className="font-semibold text-ink">Live</strong> at the top of the page to run a real crawl.
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel title="Configuration">
          <form onSubmit={start} noValidate className="space-y-6">
            <div>
              <label htmlFor={urlId} className="mb-2 block text-sm font-semibold text-ink">
                Website URL
              </label>
              <div className="relative">
                <Globe size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <input
                  id={urlId}
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  placeholder="yourwebsite.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${urlId}-err` : undefined}
                  disabled={running}
                  className="site-field pl-11"
                />
              </div>
              {error && (
                <p id={`${urlId}-err`} role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-verdict-fail">
                  <AlertCircle size={15} aria-hidden="true" /> {error}
                </p>
              )}
            </div>

            <fieldset disabled={running} className="space-y-6 disabled:opacity-60">
              <Segmented
                legend="Scope"
                value={config.scope}
                onChange={(scope) => setConfig((c) => ({ ...c, scope }))}
                options={[
                  { value: 'page', label: 'Single page', hint: 'Only the URL you enter', icon: Square },
                  { value: 'site', label: 'Full website', hint: 'Follow same-site links', icon: FileStack },
                ]}
              />

              <AnimatePresence initial={false}>
                {config.scope === 'site' && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="relative overflow-hidden">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="max-pages" className="flex justify-between text-sm font-semibold text-ink">
                          Page limit <span className="tabular-nums text-signal">{config.maxPages}</span>
                        </label>
                        <input id="max-pages" type="range" min={2} max={20} value={config.maxPages} onChange={(e) => setConfig((c) => ({ ...c, maxPages: Number(e.target.value) }))} className="mt-3 w-full accent-[#2563FF]" />
                      </div>
                      <div>
                        <label htmlFor="max-depth" className="flex justify-between text-sm font-semibold text-ink">
                          Link depth <span className="tabular-nums text-signal">{config.maxDepth}</span>
                        </label>
                        <input id="max-depth" type="range" min={1} max={3} value={config.maxDepth} onChange={(e) => setConfig((c) => ({ ...c, maxDepth: Number(e.target.value) }))} className="mt-3 w-full accent-[#2563FF]" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Segmented<Standard>
                legend="Standard"
                value={config.standard}
                onChange={(standard) => setConfig((c) => ({ ...c, standard }))}
                options={(Object.keys(STANDARD_LABEL) as Standard[]).map((s) => ({ value: s, label: STANDARD_LABEL[s] }))}
              />

              <Segmented
                legend="Viewport"
                value={config.viewport}
                onChange={(viewport) => setConfig((c) => ({ ...c, viewport }))}
                options={[
                  { value: 'desktop', label: 'Desktop', hint: '1440 × 900', icon: Monitor },
                  { value: 'mobile', label: 'Mobile', hint: '390 × 844', icon: Smartphone },
                ]}
              />

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-veil/10 bg-paper-2 p-3.5">
                <input type="checkbox" checked={config.includeBestPractices} onChange={(e) => setConfig((c) => ({ ...c, includeBestPractices: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#2563FF]" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Include best-practice rules</span>
                  <span className="mt-0.5 block text-xs text-ink-3">Headings, landmarks and other checks that aren’t WCAG requirements</span>
                </span>
              </label>
            </fieldset>

            <div className="flex flex-wrap gap-3">
              {running ? (
                <button type="button" onClick={() => handle.current?.cancel()} className="site-btn-secondary">
                  <X size={18} aria-hidden="true" /> Cancel scan
                </button>
              ) : (
                <button type="submit" className="site-btn-primary">
                  Start scan <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        </Panel>

        <Panel title="Scan status" action={isLive ? undefined : <SampleBadge />}>
          <div ref={statusRef} tabIndex={-1} className="focus:outline-none">
            <p className="sr-only" role="status" aria-live="polite">
              {phase === 'complete' ? `Scan complete. ${plural(done, 'page')}, ${plural(issues, 'issue')}.` : phase ? `${PHASES[phaseIndex]?.label ?? phase}. ${done} of ${rows.length} pages done.` : ''}
            </p>

            {!phase ? (
              <div className="flex h-full min-h-[18rem] flex-col items-center justify-center rounded-xl border border-dashed border-veil/15 px-6 text-center">
                <p className="font-display text-lg font-bold text-ink">Ready when you are</p>
                <p className="mt-2 max-w-xs text-sm text-ink-3">Progress, discovered pages and issue counts will appear here as the scan runs.</p>
              </div>
            ) : (
              <>
                <ol className="grid grid-cols-4 gap-2" aria-label="Scan stages">
                  {PHASES.map((p, i) => {
                    const state = phase === 'cancelled' || phase === 'failed' ? (i <= phaseIndex ? 'done' : 'todo') : i < phaseIndex || phase === 'complete' ? 'done' : i === phaseIndex ? 'active' : 'todo';
                    return (
                      <li key={p.key} className="min-w-0">
                        <span className={`block h-1 rounded-full ${state === 'done' ? 'bg-signal-solid' : state === 'active' ? 'animate-pulse bg-signal-solid/60' : 'bg-veil/10'}`} />
                        <span className={`mt-2 block truncate text-[11px] font-medium ${state === 'todo' ? 'text-ink-3' : 'text-ink'}`}>{p.label}</span>
                      </li>
                    );
                  })}
                </ol>

                <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Discovered', rows.length],
                    ['Completed', done],
                    ['Issues', issues],
                    ['Elapsed', `${elapsed}s`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-veil/[0.035] px-3 py-3">
                      <dt className="text-xs text-ink-3">{k}</dt>
                      <dd className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-veil/[0.06]" role="progressbar" aria-label="Pages scanned" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-signal-solid to-aqua" animate={{ width: `${phase === 'complete' ? 100 : pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 24 }} />
                </div>

                <ul className="relative mt-5 max-h-[22rem] space-y-1 overflow-y-auto pr-1" aria-label="Pages">
                  <AnimatePresence initial={false}>
                    {rows.map((r) => (
                      <motion.li key={r.url} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm">
                        {r.state === 'done' ? (
                          <CheckCircle2 size={16} className="flex-shrink-0 text-verdict-pass" aria-label="Scanned" />
                        ) : r.state === 'error' ? (
                          <XCircle size={16} className="flex-shrink-0 text-verdict-fail" aria-label="Could not be scanned" />
                        ) : r.state === 'scanning' ? (
                          <Loader2 size={16} className="flex-shrink-0 animate-spin text-signal" aria-label="Scanning" />
                        ) : (
                          <Circle size={16} className="flex-shrink-0 text-ink-3" aria-label="Queued" />
                        )}
                        <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink-2" style={{ paddingLeft: r.depth * 10 }}>
                          {r.path}
                        </span>
                        {r.state === 'done' && <span className="tabular-nums text-xs text-ink-3">{r.issues} issues</span>}
                        {r.state === 'error' && (
                          <span className="max-w-[45%] truncate text-xs text-verdict-fail" title={r.error}>
                            {r.error ?? 'Skipped'}
                          </span>
                        )}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                {phase === 'cancelled' && <p className="mt-4 text-sm text-ink-3">Scan cancelled. Nothing was saved.</p>}
                {phase === 'failed' && scanError && (
                  <p role="alert" className="mt-4 flex items-start gap-1.5 text-sm font-medium text-verdict-fail">
                    <AlertCircle size={15} className="mt-0.5 flex-shrink-0" aria-hidden="true" /> {scanError}
                  </p>
                )}

                <AnimatePresence>
                  {result && phase === 'complete' && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-signal/25 bg-signal/[0.05] p-4">
                      <p className="text-sm text-ink">
                        <span className="font-semibold">Scan complete.</span> <AnimatedNumber value={result.findings.length} /> {result.findings.length === 1 ? 'issue' : 'issues'} across {plural(result.pages.length, 'page')}.
                      </p>
                      <button
                        type="button"
                        className="site-btn-primary min-h-[42px] px-4 text-sm"
                        onClick={() => {
                          select(result.id);
                          navigate('/app');
                        }}
                      >
                        View results <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
};

export default NewScan;
