/**
 * Scan service boundary. The UI depends only on this interface.
 *
 * Integration path for the live pipeline:
 *  - startScan  → POST a scan job (crawler discovers same-origin pages up to maxPages/maxDepth,
 *                 Playwright renders each page, axe-core runs with the chosen WCAG tags),
 *                 then stream job progress (SSE or polling /scans/:id/status) as ScanEvents.
 *  - listScans / getScan → persisted scan records mapped onto SiteScan (findings = axe nodes).
 * The backend's current single-page scanner and /api/scans/crawl return a subset of this shape.
 */
import { toListItem } from './analyse';
import { SAMPLE_HISTORY, generateSampleScan, hashString, rng } from './sample';
import type { ScanConfig, ScanEvent, ScanListItem, SiteScan } from './types';

export interface ScanHandle {
  cancel: () => void;
}

export interface ScanService {
  readonly mode: 'sample' | 'live';
  listScans(): Promise<ScanListItem[]>;
  getScan(id: string): Promise<SiteScan | null>;
  startScan(config: ScanConfig, onEvent: (e: ScanEvent) => void): ScanHandle;
}

const STORAGE_KEY = 'accessiq.workspace.sampleScans.v1';

function loadStored(): SiteScan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SiteScan[]) : [];
  } catch {
    return [];
  }
}

function store(scans: SiteScan[]) {
  try {
    // keep the most recent ten simulated runs
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scans.slice(-10)));
  } catch {
    // storage full or unavailable: the run still shows for this session
  }
}

/** Sample-data implementation: simulated crawl timing, generated findings. */
export function createSampleService(): ScanService {
  let runs = loadStored();
  const all = () => [...SAMPLE_HISTORY, ...runs];

  return {
    mode: 'sample',
    async listScans() {
      return all()
        .map(toListItem)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    },
    async getScan(id) {
      return all().find((s) => s.id === id) ?? null;
    },
    startScan(config, onEvent) {
      const timers: number[] = [];
      let cancelled = false;
      const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => !cancelled && fn(), ms));

      const startedAt = new Date().toISOString();
      const id = `run-${Date.now().toString(36)}`;
      const quality = rng(hashString(config.url))() * 0.6 + 0.1;
      const scan = generateSampleScan(config, { id, startedAt, quality });
      const r = rng(hashString(id));

      onEvent({ type: 'phase', phase: 'queued' });
      let t = 500;
      at(t, () => onEvent({ type: 'phase', phase: 'discovering' }));
      // discover pages in waves, then scan them one by one while later pages are still being found
      scan.pages.forEach((p, i) => {
        t += i === 0 ? 400 : 120 + r() * 220;
        at(t, () => onEvent({ type: 'discovered', url: p.url, path: p.path, depth: p.depth }));
      });
      let s = 1300;
      at(s, () => onEvent({ type: 'phase', phase: 'scanning' }));
      scan.pages.forEach((p) => {
        at(s, () => onEvent({ type: 'page-start', url: p.url }));
        s += 450 + r() * 650;
        const issues = scan.findings.filter((f) => f.pageId === p.id).length;
        at(s, () => onEvent({ type: 'page-done', url: p.url, issues }));
      });
      s += 400;
      at(s, () => {
        const finished = { ...scan, durationMs: Date.now() - new Date(startedAt).getTime() };
        runs = [...runs, finished];
        store(runs);
        onEvent({ type: 'complete', scan: finished });
        onEvent({ type: 'phase', phase: 'complete' });
      });

      return {
        cancel() {
          cancelled = true;
          timers.forEach((x) => window.clearTimeout(x));
          onEvent({ type: 'phase', phase: 'cancelled' });
        },
      };
    },
  };
}
