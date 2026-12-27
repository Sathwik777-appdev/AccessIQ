/**
 * Multi-page site scans for the workspace.
 *   POST /api/site-scans             start a crawl (background job) → { id }
 *   GET  /api/site-scans/:id/status  live progress (poll)
 *   POST /api/site-scans/:id/cancel  stop after the current page
 *   GET  /api/site-scans             completed scans, newest first
 *   GET  /api/site-scans/:id         full result
 * Every scan belongs to the signed-in Supabase user who started it; other users get 404.
 */
import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type { ScanResult } from '@accessiq/types';
import { crawlSite, type CrawledPage } from '@accessiq/scanner';
import prisma from '../lib/prisma';
import { validate } from '../middleware/validation';
import { AppError } from '../middleware/error-handler';
import type { AuthenticatedRequest } from '../middleware/auth';
import { publicUrlSchema } from '../lib/url-validator';
import { withBrowserSlot } from '../lib/concurrency';

const router = Router();

const startLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many site scans started. Please wait a minute and try again.' },
});

const configSchema = z.object({
  url: publicUrlSchema,
  scope: z.enum(['page', 'site']),
  maxPages: z.number().int().min(1).max(20),
  maxDepth: z.number().int().min(0).max(5),
  standard: z.enum(['wcag21aa', 'wcag22aa', 'wcag22aaa']),
  viewport: z.enum(['desktop', 'mobile']),
  includeBestPractices: z.boolean(),
});
type SiteScanConfig = z.infer<typeof configSchema>;

type Phase = 'queued' | 'discovering' | 'scanning' | 'complete' | 'failed' | 'cancelled';
interface Progress {
  userId: string;
  phase: Phase;
  discovered: { url: string; path: string; depth: number }[];
  pages: Record<string, { state: 'scanning' | 'done' | 'error'; issues?: number; error?: string }>;
  error?: string;
  cancel: boolean;
}

/** Live progress for running jobs. Lost on restart; stale DB rows are then reported as interrupted. */
const progress = new Map<string, Progress>();

const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } } as const;
const WEIGHT: Record<string, number> = { critical: 10, serious: 6, moderate: 3, minor: 1 };

const pathOf = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.pathname || '/'}${u.search}`;
  } catch {
    return url;
  }
};

/** Shape the crawl into the workspace's SiteScan model (pages, one finding per failing element, rule metadata). */
function buildResult(pages: CrawledPage[]) {
  const rules: Record<string, Record<string, unknown>> = {};
  const findings: { id: string; ruleId: string; pageId: string; selector: string; html: string }[] = [];
  const pageScores: number[] = [];
  let n = 0;

  const outPages = pages.map((p, i) => {
    const pageId = `p${i + 1}`;
    const result: ScanResult = p.result;
    let penalty = 0;
    for (const v of result.violations) {
      penalty += WEIGHT[v.severity] ?? 0;
      rules[v.ruleId] ??= {
        id: v.ruleId,
        help: v.help ?? null,
        description: v.description,
        helpUrl: v.helpUrl,
        severity: v.severity,
        tags: v.tags ?? [],
        wcagCriterion: v.wcagCriterion,
        wcagCriterionName: v.wcagCriterionName,
        wcagLevel: v.wcagLevel ?? null,
        principle: v.principle,
        remediation: v.remediation ?? null,
        suggestedFixSnippet: v.suggestedFixSnippet ?? null,
        userImpact: v.userImpact ?? null,
        example: v.htmlSnippet,
      };
      const nodes = v.nodes?.length ? v.nodes : [{ selector: v.selector, html: v.htmlSnippet }];
      for (const node of nodes) findings.push({ id: `f${++n}`, ruleId: v.ruleId, pageId, selector: node.selector, html: node.html });
    }
    pageScores.push(Math.max(0, 100 - penalty));
    const path = pathOf(p.url);
    return {
      id: pageId,
      url: p.url,
      path,
      title: result.pageTitle?.trim() || path,
      depth: p.depth,
      loadMs: result.scanDurationMs,
      elementsTested: result.elementsTested ?? 0,
    };
  });

  const score = pageScores.length ? Math.round(pageScores.reduce((s, x) => s + x, 0) / pageScores.length) : 100;
  return { pages: outPages, findings, rules, score };
}

async function runJob(id: string, config: SiteScanConfig) {
  const prog = progress.get(id)!;
  const started = Date.now();
  try {
    await withBrowserSlot(async () => {
      if (prog.cancel) throw new Error('cancelled');
      prog.phase = 'discovering';
      await prisma.siteScan.update({ where: { id }, data: { status: 'running' } });

      const crawl = await crawlSite(config.url, {
        maxPages: config.scope === 'page' ? 1 : config.maxPages,
        maxDepth: config.scope === 'page' ? 0 : config.maxDepth,
        wcagVersion: config.standard === 'wcag21aa' ? '2.1' : '2.2',
        conformanceTarget: config.standard === 'wcag22aaa' ? 'AAA' : 'AA',
        viewport: VIEWPORTS[config.viewport],
        includeBestPractices: config.includeBestPractices,
        onDiscovered: (url, depth) => prog.discovered.push({ url, path: pathOf(url), depth }),
        onPageStart: (url) => {
          prog.phase = 'scanning';
          prog.pages[url] = { state: 'scanning' };
        },
        onPageDone: (url, result) => {
          prog.pages[url] = { state: 'done', issues: result.violations.reduce((s, v) => s + (v.nodes?.length || 1), 0) };
        },
        onPageError: (url, error) => {
          prog.pages[url] = { state: 'error', error: error.replace(/^Scan failed:\s*/, '') };
        },
        shouldStop: () => prog.cancel,
      });

      if (crawl.stopped) throw new Error('cancelled');
      if (!crawl.pages.length) throw new Error('None of the discovered pages could be scanned.');

      const result = buildResult(crawl.pages);
      await prisma.siteScan.update({
        where: { id },
        data: {
          status: 'completed',
          result: JSON.stringify({ pages: result.pages, findings: result.findings, rules: result.rules, durationMs: Date.now() - started }),
          pageCount: result.pages.length,
          findingCount: result.findings.length,
          score: result.score,
          completedAt: new Date(),
        },
      });
      prog.phase = 'complete';
    });
  } catch (err) {
    const cancelled = prog.cancel || (err instanceof Error && err.message === 'cancelled');
    const message = cancelled ? null : err instanceof Error ? err.message.replace(/^Scan failed:\s*/, '') : String(err);
    prog.phase = cancelled ? 'cancelled' : 'failed';
    prog.error = message ?? undefined;
    await prisma.siteScan
      .update({ where: { id }, data: { status: cancelled ? 'cancelled' : 'failed', error: message, completedAt: new Date() } })
      .catch((e) => console.error('Failed to record site scan outcome:', e));
  } finally {
    // keep finished progress briefly so the final poll sees it
    setTimeout(() => progress.delete(id), 10 * 60 * 1000).unref();
  }
}

const userIdOf = (req: Request) => (req as AuthenticatedRequest).user!.id;

/** Live progress for one of the user's own scans, if it's in memory. */
const ownProgress = (req: Request) => {
  const live = progress.get(req.params.id);
  return live && live.userId === userIdOf(req) ? live : undefined;
};

router.post('/', startLimiter, validate(configSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const config = req.body as SiteScanConfig;
    const userId = userIdOf(req);
    const host = new URL(config.url).hostname;
    const row = await prisma.siteScan.create({ data: { userId, rootUrl: config.url, host, config: JSON.stringify(config) } });
    progress.set(row.id, { userId, phase: 'queued', discovered: [], pages: {}, cancel: false });
    void runJob(row.id, config);
    res.status(202).json({ id: row.id, status: 'queued' });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const live = ownProgress(req);
    if (live) {
      return res.json({
        id: req.params.id,
        phase: live.phase,
        discovered: live.discovered,
        pages: Object.entries(live.pages).map(([url, p]) => ({ url, ...p })),
        error: live.error ?? null,
      });
    }
    const row = await prisma.siteScan.findFirst({ where: { id: req.params.id, userId: userIdOf(req) }, select: { status: true, error: true } });
    if (!row) throw new AppError('Site scan not found', 404);
    let phase: Phase = row.status === 'completed' ? 'complete' : (row.status as Phase);
    let error = row.error;
    if (row.status === 'queued' || row.status === 'running') {
      // the server restarted mid-scan
      phase = 'failed';
      error = 'The scan was interrupted. Please run it again.';
      await prisma.siteScan.update({ where: { id: req.params.id }, data: { status: 'failed', error, completedAt: new Date() } });
    }
    res.json({ id: req.params.id, phase, discovered: [], pages: [], error });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/cancel', (req: Request, res: Response) => {
  const live = ownProgress(req);
  if (live && (live.phase === 'queued' || live.phase === 'discovering' || live.phase === 'scanning')) live.cancel = true;
  res.json({ ok: true });
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.siteScan.findMany({
      where: { userId: userIdOf(req), status: 'completed' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, host: true, rootUrl: true, createdAt: true, pageCount: true, findingCount: true, score: true },
    });
    res.json(
      rows.map((r) => ({
        id: r.id,
        host: r.host,
        rootUrl: r.rootUrl,
        startedAt: r.createdAt.toISOString(),
        pageCount: r.pageCount,
        findingCount: r.findingCount,
        score: r.score ?? 0,
        source: 'live',
      })),
    );
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const row = await prisma.siteScan.findFirst({ where: { id: req.params.id, userId: userIdOf(req) } });
    if (!row || row.status !== 'completed' || !row.result) throw new AppError('Site scan not found', 404);
    const result = JSON.parse(row.result);
    res.json({
      id: row.id,
      host: row.host,
      rootUrl: row.rootUrl,
      startedAt: row.createdAt.toISOString(),
      durationMs: result.durationMs ?? 0,
      config: { url: row.rootUrl, ...JSON.parse(row.config) },
      pages: result.pages,
      findings: result.findings,
      rawRules: result.rules,
      source: 'live',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
