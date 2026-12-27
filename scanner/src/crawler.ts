import { Browser, BrowserContext, chromium } from 'playwright';
import { CrawlPageSummary, DomainCrawlReport, ScanResult } from '@accessiq/types';
import { scanUrl, ScanOptions } from './scan';
import { assertPublicUrl, assertSafeNavigation, installNetworkGuard } from './url-safety';

const MAX_PAGES_HARD_LIMIT = 20;
const MAX_QUEUE_SIZE = 200;
const SKIP_EXTENSIONS = /\.(pdf|jpg|jpeg|png|gif|webp|avif|zip|rar|docx?|xlsx?|pptx?|mp4|mp3|svg|xml|json|txt)$/i;

function normalizeUrl(raw: string): string {
  return raw.split('#')[0].replace(/\/+$/, '');
}

export interface CrawlSiteOptions extends Pick<ScanOptions, 'wcagVersion' | 'conformanceTarget' | 'viewport' | 'includeBestPractices'> {
  maxPages?: number;
  /** Link depth from the root page (0 = root only). */
  maxDepth?: number;
  timeout?: number;
  /** A same-origin page was found and will be scanned (emitted at most maxPages times). */
  onDiscovered?: (url: string, depth: number) => void;
  onPageStart?: (url: string) => void;
  onPageDone?: (url: string, result: ScanResult, depth: number) => void;
  /** A page couldn't be loaded or scanned; the crawl continues. */
  onPageError?: (url: string, error: string) => void;
  /** Polled between pages; return true to stop early. */
  shouldStop?: () => boolean;
}

export interface CrawledPage {
  url: string;
  depth: number;
  result: ScanResult;
}

export interface CrawlSiteResult {
  rootUrl: string;
  host: string;
  pages: CrawledPage[];
  stopped: boolean;
}

/**
 * Breadth-first, same-origin crawl. Each page is rendered in Chromium and audited with axe-core;
 * links are extracted from every scanned page until maxPages is reached.
 */
export async function crawlSite(rootUrl: string, options: CrawlSiteOptions = {}): Promise<CrawlSiteResult> {
  const maxPages = Math.max(1, Math.min(options.maxPages || 5, MAX_PAGES_HARD_LIMIT));
  const maxDepth = Math.max(0, options.maxDepth ?? 3);
  const timeout = options.timeout || 25000;

  await assertPublicUrl(rootUrl);

  const parsedRoot = new URL(rootUrl);
  const rootOrigin = parsedRoot.origin;
  const rootHost = parsedRoot.hostname;

  const queue: Array<{ url: string; depth: number }> = [{ url: normalizeUrl(rootUrl) || rootOrigin, depth: 0 }];
  const seen = new Set<string>(queue.map((q) => q.url));
  const announced = new Set<string>();
  const pages: CrawledPage[] = [];
  let rootError: string | null = null;
  let stopped = false;

  const announce = (url: string, depth: number) => {
    if (announced.has(url) || announced.size >= maxPages) return;
    announced.add(url);
    options.onDiscovered?.(url, depth);
  };
  announce(queue[0].url, 0);

  let browser: Browser | null = null;
  let linkContext: BrowserContext | null = null;

  try {
    browser = await chromium.launch({ headless: true });
    // Separate guarded context used only for link extraction
    linkContext = await browser.newContext({ serviceWorkers: 'block' });
    await installNetworkGuard(linkContext);

    while (queue.length > 0 && pages.length < maxPages) {
      if (options.shouldStop?.()) {
        stopped = true;
        break;
      }
      const current = queue.shift()!;
      // a page queued beyond the announced budget only runs when earlier pages failed
      announce(current.url, current.depth);
      options.onPageStart?.(current.url);

      try {
        const result = await scanUrl(current.url, {
          wcagVersion: options.wcagVersion ?? '2.2',
          conformanceTarget: options.conformanceTarget ?? 'AA',
          viewport: options.viewport,
          includeBestPractices: options.includeBestPractices,
          timeout,
          browser,
        });

        // Don't report failed page loads as "0 violations"
        if (result.error) {
          if (current.depth === 0) rootError = result.error;
          options.onPageError?.(current.url, result.error);
          continue;
        }

        pages.push({ url: current.url, depth: current.depth, result });
        options.onPageDone?.(current.url, result, current.depth);

        if (pages.length < maxPages && current.depth < maxDepth) {
          const page = await linkContext.newPage();
          try {
            const response = await page.goto(current.url, { waitUntil: 'domcontentloaded', timeout: 10000 });
            await assertSafeNavigation(page, response);
            const hrefs = await page.evaluate(() =>
              Array.from(document.querySelectorAll('a[href]'))
                .map((a) => (a as HTMLAnchorElement).href)
                .filter(Boolean),
            );
            for (const raw of hrefs) {
              if (queue.length >= MAX_QUEUE_SIZE) break;
              try {
                const link = new URL(raw, rootOrigin);
                if (link.hostname !== rootHost || (link.protocol !== 'http:' && link.protocol !== 'https:')) continue;
                const normalized = normalizeUrl(link.href);
                if (SKIP_EXTENSIONS.test(link.pathname) || seen.has(normalized)) continue;
                seen.add(normalized);
                queue.push({ url: normalized, depth: current.depth + 1 });
                announce(normalized, current.depth + 1);
              } catch {
                // Ignore malformed hrefs
              }
            }
          } catch {
            // Non-critical if link extraction fails
          } finally {
            await page.close().catch(() => {});
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        options.onPageError?.(current.url, message);
      }
    }

    if (pages.length === 0 && rootError && !stopped) {
      throw new Error(rootError);
    }
    return { rootUrl, host: rootHost, pages, stopped };
  } finally {
    if (linkContext) await linkContext.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  }
}

/** Summary report used by POST /api/scans/crawl. */
export async function crawlAndAuditDomain(
  rootUrl: string,
  options: { maxPages?: number; maxDepth?: number; timeout?: number } = {},
): Promise<DomainCrawlReport> {
  const crawl = await crawlSite(rootUrl, { ...options, maxDepth: options.maxDepth ?? 5 });
  const normalizedRoot = normalizeUrl(rootUrl);
  const recurring = new Map<string, { description: string; pageCount: number; nodeCount: number }>();

  const pageSummaries: CrawlPageSummary[] = crawl.pages.map(({ url, depth, result }) => {
    result.violations.forEach((v) => {
      const existing = recurring.get(v.ruleId) || { description: v.description, pageCount: 0, nodeCount: 0 };
      existing.pageCount += 1;
      existing.nodeCount += v.nodeCount || 1;
      recurring.set(v.ruleId, existing);
    });
    let title = url === normalizedRoot ? 'Home / Portal Root' : new URL(url).pathname;
    if (title.length > 35) title = title.slice(0, 32) + '...';
    return {
      url,
      title,
      depth,
      totalViolations: result.totalViolations,
      criticalCount: result.violationsBySeverity.critical,
      seriousCount: result.violationsBySeverity.serious,
      moderateCount: result.violationsBySeverity.moderate,
      minorCount: result.violationsBySeverity.minor,
      passRate: Math.max(0, Math.round(((50 - result.totalViolations) / 50) * 100)),
      scanDurationMs: result.scanDurationMs,
    };
  });

  const sum = (f: (p: CrawlPageSummary) => number) => pageSummaries.reduce((s, p) => s + f(p), 0);
  return {
    rootUrl,
    domain: crawl.host,
    totalPagesScanned: pageSummaries.length,
    averagePassRate: pageSummaries.length ? Math.round(sum((p) => p.passRate) / pageSummaries.length) : 0,
    totalDomainViolations: sum((p) => p.totalViolations),
    criticalTotal: sum((p) => p.criticalCount),
    seriousTotal: sum((p) => p.seriousCount),
    pages: pageSummaries,
    topRecurringViolations: Array.from(recurring.entries())
      .map(([ruleId, d]) => ({ ruleId, description: d.description, affectedPagesCount: d.pageCount, totalElements: d.nodeCount }))
      .sort((a, b) => b.totalElements - a.totalElements)
      .slice(0, 6),
  };
}
