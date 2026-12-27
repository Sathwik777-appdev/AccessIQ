import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ArrowUpRight, Check, Loader2, Lock, RotateCcw } from 'lucide-react';
import { api, ScanHistoryItem, ScanResultDetail } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../lib/sanitize-url';
import { ScanForm } from '../components/ScanForm';
import { normaliseScanUrl } from '../lib/url';
import { usePageMeta } from '../hooks/usePageMeta';

// Charts (recharts) load only once there is a result to show
const AuditDashboard = lazy(() => import('../components/AuditDashboard'));

type ScanState =
  | { phase: 'running'; startedAt: number }
  | { phase: 'done'; result: ScanResultDetail; targetId: string; history: ScanHistoryItem[] }
  | { phase: 'error'; message: string };

const CHECKS = ['Colour contrast', 'Images and alt text', 'Form labels', 'Keyboard access', 'ARIA and roles', 'Page structure'];

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const DashboardFallback = () => (
  <div className="flex items-center gap-3 py-16 text-ink-2" role="status">
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Preparing your report…
  </div>
);

export const ScanResults: React.FC = () => {
  const [params] = useSearchParams();
  const location = useLocation();
  const { user, loading: authLoading, ensureSession } = useAuth();
  const [state, setState] = useState<ScanState | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const startedFor = useRef<string | null>(null);

  const rawUrl = params.get('url') ?? '';
  const parsed = rawUrl ? normaliseScanUrl(rawUrl) : null;
  const url = parsed && 'url' in parsed ? parsed.url : null;
  const host = url ? hostOf(url) : '';

  usePageMeta(host ? `Scan of ${host}` : 'Scan a website', 'Scan any public website for WCAG 2.2 AA accessibility issues.');

  useEffect(() => ensureSession(), [ensureSession]);

  // Run the scan once per URL (and again on explicit retry / re-scan)
  useEffect(() => {
    if (!url || !user) return;
    const key = `${url}#${attempt}`;
    if (startedFor.current === key) return;
    startedFor.current = key;

    setElapsed(0);
    setState({ phase: 'running', startedAt: Date.now() });
    (async () => {
      try {
        const quick = await api.quickScan(url);
        const [result, target] = await Promise.all([
          api.fetchScanResult(quick.scanResultId),
          api.fetchTarget(quick.targetId).catch(() => null),
        ]);
        if (startedFor.current === key) {
          setState({ phase: 'done', result, targetId: quick.targetId, history: target?.scans ?? [] });
        }
      } catch (err) {
        if (startedFor.current === key) {
          setState({ phase: 'error', message: getErrorMessage(err, 'The scan could not be completed.') });
        }
      }
    })();
  }, [url, user, attempt]);

  // Elapsed-time readout while scanning (real time, not a fake progress bar)
  useEffect(() => {
    if (state?.phase !== 'running') return;
    const timer = window.setInterval(() => setElapsed((Date.now() - state.startedAt) / 1000), 200);
    return () => window.clearInterval(timer);
  }, [state]);

  // ── No URL yet: show the scanner ──
  if (!url) {
    return (
      <section className="site-container pb-section pt-12 lg:pt-20" aria-labelledby="scan-title">
        <p className="chip">Scan</p>
        <h1 id="scan-title" className="mt-8 max-w-4xl font-display text-display-l font-extrabold text-ink">
          Scan a website for <span className="text-gradient">accessibility issues.</span>
        </h1>
        <div className="glass mt-12 max-w-3xl p-4 sm:p-5">
          <ScanForm autoFocus initialUrl={rawUrl} />
          {parsed && 'error' in parsed && (
            <p role="alert" className="mt-3 text-sm font-medium text-verdict-fail">
              {parsed.error}
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="site-container pb-section pt-10 lg:pt-14" aria-labelledby="scan-title">
      <div className="flex flex-col gap-6 pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="chip">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua" aria-hidden="true" />
            Accessibility audit · WCAG 2.2 AA
          </p>
          <h1 id="scan-title" className="mt-6 break-words font-display text-display-l font-extrabold text-ink">
            {host}
          </h1>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex max-w-full items-center gap-1.5 font-mono text-sm text-ink-2 hover:text-ink"
          >
            <span className="truncate">{url}</span>
            <ArrowUpRight size={14} aria-hidden="true" className="flex-shrink-0" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
        <div className="w-full lg:w-[28rem]">
          <ScanForm size="compact" key={url} />
        </div>
      </div>

      {authLoading && (
        <div className="glass flex items-center gap-3 p-8 text-ink-2" role="status">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Checking your session…
        </div>
      )}

      {/* Signed out */}
      {!authLoading && !user && (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="glass-strong p-8 sm:p-12">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-veil/[0.06] ring-1 ring-veil/10">
              <Lock size={22} strokeWidth={1.5} className="text-aqua" aria-hidden="true" />
            </span>
            <h2 className="mt-6 font-display text-display-m font-extrabold text-ink">Sign in to run this scan.</h2>
            <p className="mt-4 max-w-measure text-lead text-ink-2">
              Scans run in a real browser on our servers, so they’re available to signed-in accounts. Your link is kept —
              the scan starts as soon as you’re back.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link to="/login" state={{ from: { pathname: location.pathname, search: location.search } }} className="site-btn-primary">
                <span>Sign in and scan</span>
                <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />
              </Link>
              <Link to="/contact" className="site-btn-secondary">
                Request access
              </Link>
            </div>
          </div>
          <div className="glass p-8">
            <p className="meta-label">Your report will include</p>
            <ul className="mt-5 space-y-3">
              {['Accessibility score and grade', 'Charts by severity and WCAG principle', 'Every issue with a suggested fix', 'Downloadable PDF and CSV'].map((c) => (
                <li key={c} className="flex items-start gap-3 text-[0.9375rem] text-ink">
                  <Check size={18} className="mt-0.5 flex-shrink-0 text-aqua" aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Running */}
      {user && state?.phase === 'running' && (
        <div className="glass-strong relative overflow-hidden p-8 sm:p-12" role="status" aria-live="polite">
          <div className="absolute inset-x-0 top-0 h-px overflow-hidden bg-veil/10" aria-hidden="true">
            <div className="h-px w-1/3 animate-[scan-progress_1.6s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-aqua to-transparent" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Loader2 className="h-7 w-7 animate-spin text-aqua" aria-hidden="true" />
            <p className="font-display text-display-s font-extrabold text-ink">Scanning {host}…</p>
            <span className="chip tabular-nums" aria-hidden="true">
              {elapsed.toFixed(1)}s
            </span>
          </div>
          <p className="mt-4 max-w-measure text-base text-ink-2">
            Loading the page in a real browser and running every WCAG 2.2 AA rule. This usually takes under a minute.
          </p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CHECKS.map((c, i) => (
              <li
                key={c}
                className="flex items-center gap-3 rounded-xl border border-veil/[0.07] bg-veil/[0.03] px-4 py-3 text-sm text-ink-2"
                style={{ animation: `fade-up 0.5s ${i * 120}ms both` }}
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-aqua" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Error */}
      {user && state?.phase === 'error' && (
        <div role="alert" className="glass-strong p-8 sm:p-12">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-verdict-fail/10 ring-1 ring-verdict-fail/30">
            <AlertTriangle size={22} strokeWidth={1.5} className="text-verdict-fail" aria-hidden="true" />
          </span>
          <h2 className="mt-6 font-display text-display-m font-extrabold text-ink">We couldn’t scan this page.</h2>
          <p className="mt-4 max-w-measure text-lead text-ink-2">{state.message}</p>
          <p className="mt-2 max-w-measure text-base text-ink-3">
            Check the address opens in your browser and is publicly reachable, then try again.
          </p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className="site-btn-secondary mt-10">
            <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      )}

      {/* Results */}
      {user && state?.phase === 'done' && (
        <Suspense fallback={<DashboardFallback />}>
          <AuditDashboard
            result={state.result}
            targetId={state.targetId}
            history={state.history}
            onRescan={() => setAttempt((a) => a + 1)}
          />
        </Suspense>
      )}
    </section>
  );
};

export default ScanResults;
