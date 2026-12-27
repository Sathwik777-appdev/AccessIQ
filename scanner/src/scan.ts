import { chromium, Browser, BrowserContext, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'crypto';
import { ScanResult, Violation, WcagVersion, ConformanceTarget } from '@accessiq/types';
import { mapAxeViolation, getWcagTagsForTarget } from './rule-mapper';
import { assertPublicUrl, assertSafeNavigation, installNetworkGuard } from './url-safety';

type AxeViolationInput = Parameters<typeof mapAxeViolation>[0];

export interface ScanOptions {
  wcagVersion?: WcagVersion;
  conformanceTarget?: ConformanceTarget;
  timeout?: number;
  waitForSelector?: string;
  browser?: Browser;
  /** Permit file:// URLs. Only set this for trusted, server-controlled targets (e.g. demo pages). */
  allowFileUrls?: boolean;
  /** Browser viewport; defaults to 1280×720. */
  viewport?: { width: number; height: number };
  /** Run axe best-practice rules as well as WCAG rules (default true). */
  includeBestPractices?: boolean;
}

const AXE_TIMEOUT_MS = 60000;

/**
 * Scans a URL for accessibility violations using Playwright + axe-core.
 *
 * Launches a headless Chromium browser, navigates to the URL, waits for
 * network idle, then runs axe-core with the specified WCAG tags.
 *
 * Returns a fully-formed ScanResult object. On error, returns a partial
 * result with an error flag rather than crashing.
 */
export async function scanUrl(url: string, options: ScanOptions = {}): Promise<ScanResult> {
  const {
    wcagVersion = '2.2',
    conformanceTarget = 'AA',
    timeout = 30000,
    browser: providedBrowser,
    allowFileUrls = false,
    viewport = { width: 1280, height: 720 },
    includeBestPractices = true,
  } = options;

  const scanId = randomUUID();
  const startTime = Date.now();
  let browser: Browser | null = providedBrowser || null;
  let context: BrowserContext | null = null;
  let axeTimer: NodeJS.Timeout | undefined;

  try {
    await assertPublicUrl(url, { allowFileUrls });

    if (!browser) {
      browser = await chromium.launch({ headless: true });
    }

    context = await browser.newContext({
      viewport,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 AccessIQ-Scanner/1.0',
      serviceWorkers: 'block',
    });
    await installNetworkGuard(context, { allowFileUrls });

    const page: Page = await context.newPage();

    // Navigate to the URL with timeout
    try {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
      await assertSafeNavigation(page, response, { allowFileUrls });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      if (
        message.includes('ERR_NAME_NOT_RESOLVED') ||
        message.includes('ERR_CONNECTION_REFUSED') ||
        message.includes('ERR_CONNECTION_TIMED_OUT')
      ) {
        throw new Error('Website not found! Enter a valid Website');
      }
      throw e;
    }

    // Optional: wait for a specific selector
    if (options.waitForSelector) {
      await page.waitForSelector(options.waitForSelector, { timeout: 10000 });
    }

    // Small delay for any late-loading JS
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

    // Get WCAG tags based on version and conformance target
    const wcagTags = getWcagTagsForTarget(wcagVersion, conformanceTarget).filter(
      (t) => includeBestPractices || t !== 'best-practice',
    );

    // Run axe-core accessibility analysis (timer is cleared so it can't keep the process alive)
    const axeResults = await Promise.race([
      new AxeBuilder({ page }).withTags(wcagTags).analyze(),
      new Promise<never>((_, reject) => {
        axeTimer = setTimeout(() => reject(new Error('Axe-core analysis timed out')), AXE_TIMEOUT_MS);
      }),
    ]);

    // Map axe-core violations to our schema
    const violations: Violation[] = axeResults.violations.flatMap((axeViolation) =>
      mapAxeViolation(axeViolation as unknown as AxeViolationInput, scanId),
    );

    const elementsTested = [axeResults.passes, axeResults.violations, axeResults.incomplete].reduce(
      (sum, group) => sum + group.reduce((n, r) => n + r.nodes.length, 0),
      0,
    );
    const pageTitle = await page.title().catch(() => '');

    // Calculate severity breakdown
    const violationsBySeverity = {
      critical: violations.filter((v) => v.severity === 'critical').length,
      serious: violations.filter((v) => v.severity === 'serious').length,
      moderate: violations.filter((v) => v.severity === 'moderate').length,
      minor: violations.filter((v) => v.severity === 'minor').length,
    };

    return {
      id: scanId,
      scanTargetId: '', // Set by the caller
      timestamp: new Date().toISOString(),
      url,
      tool: 'axe-core',
      wcagVersion,
      conformanceTarget,
      totalViolations: violations.length,
      violationsBySeverity,
      violations,
      lighthouseScore: null,
      scanDurationMs: Date.now() - startTime,
      error: null,
      pageTitle,
      elementsTested,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Return a partial result with error flag rather than crashing
    return {
      id: scanId,
      scanTargetId: '',
      timestamp: new Date().toISOString(),
      url,
      tool: 'axe-core',
      wcagVersion,
      conformanceTarget,
      totalViolations: 0,
      violationsBySeverity: { critical: 0, serious: 0, moderate: 0, minor: 0 },
      violations: [],
      lighthouseScore: null,
      scanDurationMs: Date.now() - startTime,
      error: `Scan failed: ${errorMessage}`,
    };
  } finally {
    if (axeTimer) clearTimeout(axeTimer);
    if (context) await context.close().catch(() => {});
    if (browser && !providedBrowser) {
      await browser.close().catch(() => {});
    }
  }
}
