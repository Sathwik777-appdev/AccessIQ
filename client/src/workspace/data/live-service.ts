/**
 * Live implementation of ScanService, backed by the server's site-scan API
 * (server/src/routes/site-scans.ts): the crawler discovers same-origin pages, Playwright renders
 * each one, axe-core audits it, and the finished scan is saved to the database.
 */
import { API_BASE } from '../../services/api';
import { getAccessToken } from '../../lib/supabase';
import { registerRules, type RawRule } from './live-rules';
import type { ScanService } from './service';
import type { ScanEvent, ScanListItem, ScanPhase, SiteScan } from './types';

export class UnauthorizedError extends Error {
  constructor() {
    super('Sign in to run and view live scans.');
  }
}

/** Shown when the API can't be reached at all, instead of the browser's own "Load failed". */
export const SERVER_UNREACHABLE =
  'Couldn’t reach the AccessIQ server. It may be starting up after a quiet spell, so wait a few seconds and try again.';

// The server sleeps when idle and takes a few seconds to wake, during which requests fail or
// return a gateway error. Retry those (and only those) with backoff: about 15 seconds in all.
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];
// Vercel tags errors from its own gateway (not from AccessIQ) with an x-vercel-error header
const isWakingResponse = (res: Response) =>
  res.status === 502 || res.status === 503 || res.status === 504 || (res.status >= 500 && res.headers.has('x-vercel-error'));

async function send(path: string, init: RequestInit | undefined, token: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    let res: Response | null = null;
    try {
      res = await fetch(`${API_BASE}/site-scans${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init?.headers },
      });
    } catch {
      // network failure: the server is unreachable or restarting
    }
    if (res && !isWakingResponse(res)) return res;
    if (attempt >= RETRY_DELAYS_MS.length) {
      if (res) return res;
      throw new Error(SERVER_UNREACHABLE);
    }
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new UnauthorizedError();
  const res = await send(path, init, token);
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    let message = isWakingResponse(res) ? SERVER_UNREACHABLE : `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body.error === 'string') message = body.error;
    } catch {
      // non-JSON error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

interface StatusResponse {
  phase: ScanPhase;
  discovered: { url: string; path: string; depth: number }[];
  pages: { url: string; state: 'scanning' | 'done' | 'error'; issues?: number; error?: string }[];
  error: string | null;
}

type ScanResponse = SiteScan & { rawRules: Record<string, RawRule> };

const POLL_MS = 1000;

export function createLiveService(onUnauthorized: () => void): ScanService {
  const cache = new Map<string, SiteScan>();
  const guard = async <T,>(p: Promise<T>): Promise<T> => {
    try {
      return await p;
    } catch (e) {
      if (e instanceof UnauthorizedError) onUnauthorized();
      throw e;
    }
  };

  const getScan = async (id: string): Promise<SiteScan | null> => {
    const hit = cache.get(id);
    if (hit) return hit;
    try {
      const { rawRules, ...scan } = await guard(call<ScanResponse>(`/${encodeURIComponent(id)}`));
      registerRules(rawRules);
      cache.set(id, scan);
      return scan;
    } catch (e) {
      if (e instanceof UnauthorizedError) throw e;
      return null;
    }
  };

  return {
    mode: 'live',
    listScans: () => guard(call<ScanListItem[]>('')),
    getScan,
    startScan(config, onEvent) {
      let stopped = false;
      let timer: number | undefined;
      let jobId: string | null = null;
      const seen = new Set<string>();
      const pageState = new Map<string, string>();
      let lastPhase: ScanPhase | null = null;

      const emit = (e: ScanEvent) => !stopped && onEvent(e);
      const setPhase = (phase: ScanPhase) => {
        if (phase === lastPhase) return;
        lastPhase = phase;
        emit({ type: 'phase', phase });
      };
      const fail = (message: string) => {
        emit({ type: 'error', message });
        stopped = true;
      };

      const poll = async () => {
        if (stopped || !jobId) return;
        try {
          const s = await guard(call<StatusResponse>(`/${jobId}/status`));
          if (stopped) return;
          for (const d of s.discovered) {
            if (seen.has(d.url)) continue;
            seen.add(d.url);
            emit({ type: 'discovered', ...d });
          }
          for (const p of s.pages) {
            const key = `${p.state}:${p.issues ?? ''}`;
            if (pageState.get(p.url) === key) continue;
            pageState.set(p.url, key);
            if (p.state === 'scanning') emit({ type: 'page-start', url: p.url });
            else if (p.state === 'done') emit({ type: 'page-done', url: p.url, issues: p.issues ?? 0 });
            else emit({ type: 'page-error', url: p.url, message: p.error ?? 'Could not be scanned' });
          }
          if (s.phase === 'complete') {
            const scan = await getScan(jobId);
            if (!scan) return fail('The scan finished but its results could not be loaded.');
            emit({ type: 'complete', scan });
            setPhase('complete');
            stopped = true;
            return;
          }
          if (s.phase === 'failed') return fail(s.error || 'The scan failed.');
          if (s.phase === 'cancelled') {
            setPhase('cancelled');
            stopped = true;
            return;
          }
          setPhase(s.phase);
        } catch (e) {
          return fail(e instanceof Error ? e.message : 'Lost contact with the scanner.');
        }
        timer = window.setTimeout(poll, POLL_MS);
      };

      setPhase('queued');
      guard(call<{ id: string }>('', { method: 'POST', body: JSON.stringify(config) }))
        .then(({ id }) => {
          jobId = id;
          void poll();
        })
        .catch((e) => fail(e instanceof Error ? e.message : 'Could not start the scan.'));

      return {
        cancel() {
          if (stopped) return;
          window.clearTimeout(timer);
          if (jobId) void call(`/${jobId}/cancel`, { method: 'POST' }).catch(() => {});
          setPhase('cancelled');
          stopped = true;
        },
      };
    },
  };
}
