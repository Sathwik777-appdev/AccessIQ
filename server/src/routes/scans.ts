import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { validate } from '../middleware/validation';
import { AppError } from '../middleware/error-handler';
import { publicUrlSchema } from '../lib/url-validator';
import { withBrowserSlot } from '../lib/concurrency';
import { persistScanResult } from '../lib/persist-scan';
import {
  scanUrl,
  traceKeyboardFocus,
  crawlAndAuditDomain,
  tunePaletteForContrast,
  runIndicAudit,
} from '@accessiq/scanner';

const router = Router();

// Applied only to POST endpoints that launch browser scans — never to GET polling endpoints
const scanLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many scan requests. Please wait a minute and try again.' },
});

const createScanSchema = z.object({
  scanTargetId: z.string().trim().min(1).max(128),
});

const quickScanSchema = z.object({
  url: publicUrlSchema,
  siteName: z.string().trim().max(200).optional(),
});

const keyboardScanSchema = z.object({
  url: publicUrlSchema,
  maxSteps: z.number().int().min(1).max(100).optional().default(30),
});

const crawlScanSchema = z.object({
  url: publicUrlSchema,
  maxPages: z.number().int().min(1).max(8).optional().default(5),
});

const paletteScanSchema = z.object({
  pairs: z
    .array(
      z.object({
        fg: z.string().trim().min(1).max(64),
        bg: z.string().trim().min(1).max(64),
        label: z.string().trim().max(64).optional(),
      }),
    )
    .min(1)
    .max(50),
});

const indicScanSchema = z.object({
  url: publicUrlSchema,
});

// POST /api/scans — trigger a new scan (background job)
router.post(
  '/',
  scanLimiter,
  validate(createScanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { scanTargetId } = req.body;

      const target = await prisma.scanTarget.findUnique({
        where: { id: scanTargetId },
      });

      if (!target) {
        throw new AppError('ScanTarget not found', 404);
      }

      // Create a scan job
      const job = await prisma.scanJob.create({
        data: {
          scanTargetId: target.id,
          status: 'pending',
        },
      });

      // Start background scan (don't await — return immediately)
      void (async () => {
        try {
          await withBrowserSlot(async () => {
            await prisma.scanJob.update({
              where: { jobId: job.jobId },
              data: { status: 'running' },
            });

            const scanOutput = await scanUrl(target.url, {
              wcagVersion: '2.2',
              conformanceTarget: 'AA',
              timeout: 30000,
              allowFileUrls: target.siteType === 'demo-page',
            });

            if (scanOutput.error && scanOutput.totalViolations === 0) {
              throw new Error(scanOutput.error);
            }

            const scanResult = await persistScanResult(prisma, target, scanOutput);

            await prisma.scanJob.update({
              where: { jobId: job.jobId },
              data: {
                status: 'completed',
                scanResultId: scanResult.id,
                completedAt: new Date(),
              },
            });
          });
        } catch (error: unknown) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.error('Scanner error:', errorMsg);
          try {
            await prisma.scanJob.update({
              where: { jobId: job.jobId },
              data: {
                status: 'failed',
                error: errorMsg,
                completedAt: new Date(),
              },
            });
          } catch (dbError) {
            console.error('Failed to update scan job status to failed:', dbError);
          }
        }
      })();

      res.status(202).json({ jobId: job.jobId, status: 'pending' });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/scans/quick — run an on-demand audit directly and return result
router.post(
  '/quick',
  scanLimiter,
  validate(quickScanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { url, siteName } = req.body;

      // Run the scan before creating a target record so unreachable URLs don't pollute the DB
      const scanOutput = await withBrowserSlot(() =>
        scanUrl(url, {
          wcagVersion: '2.2',
          conformanceTarget: 'AA',
          timeout: 20000,
        }),
      );

      if (scanOutput.error && scanOutput.totalViolations === 0) {
        throw new AppError(scanOutput.error, 422);
      }

      let target = await prisma.scanTarget.findFirst({
        where: { url },
      });

      if (!target) {
        let derivedName = siteName;
        if (!derivedName) {
          try {
            const parsed = new URL(url);
            derivedName = parsed.hostname.replace(/^www\./, '');
          } catch {
            derivedName = 'Web Target';
          }
        }

        target = await prisma.scanTarget.create({
          data: {
            url,
            siteName: derivedName,
            siteType: 'central-govt',
            country: 'India',
          },
        });
      }

      const scanResult = await persistScanResult(prisma, target, scanOutput);

      res.json({
        scanResultId: scanResult.id,
        targetId: target.id,
        siteName: target.siteName,
        totalViolations: scanResult.totalViolations,
        violationsBySeverity: scanOutput.violationsBySeverity,
        scanDurationMs: scanResult.scanDurationMs,
        error: scanResult.error || null,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/scans/keyboard — physically trace Tab focus and detect focus traps
router.post(
  '/keyboard',
  scanLimiter,
  validate(keyboardScanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { url, maxSteps } = req.body;
      const report = await withBrowserSlot(() => traceKeyboardFocus(url, { maxSteps }));
      res.json(report);
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/scans/crawl — multi-page domain spider audit
router.post(
  '/crawl',
  scanLimiter,
  validate(crawlScanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { url, maxPages } = req.body;
      const report = await withBrowserSlot(() =>
        crawlAndAuditDomain(url, { maxPages: Math.min(maxPages, 8) }),
      );
      res.json(report);
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/scans/palette — mathematical contrast tuner & CSS generator
router.post(
  '/palette',
  validate(paletteScanSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { pairs } = req.body;
      const report = tunePaletteForContrast(pairs);
      res.json(report);
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/scans/indic — GIGW 3.0 Kannada and Indic script compliance check
router.post(
  '/indic',
  scanLimiter,
  validate(indicScanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { url } = req.body;
      const report = await withBrowserSlot(() => runIndicAudit(url));
      res.json(report);
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/scans/:id/status — check scan job status
router.get('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await prisma.scanJob.findUnique({
      where: { jobId: req.params.id },
    });

    if (!job) {
      throw new AppError('ScanJob not found', 404);
    }

    res.json({
      jobId: job.jobId,
      status: job.status,
      scanResultId: job.scanResultId,
      error: job.error,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt?.toISOString() || null,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/scans/:id — full scan result with violations
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await prisma.scanResult.findUnique({
      where: { id: req.params.id },
      include: { violations: true, scanTarget: true },
    });

    if (!result) {
      throw new AppError('ScanResult not found', 404);
    }

    res.json({
      id: result.id,
      scanTargetId: result.scanTargetId,
      siteName: result.scanTarget.siteName,
      timestamp: result.timestamp.toISOString(),
      url: result.url,
      tool: result.tool,
      wcagVersion: result.wcagVersion,
      conformanceTarget: result.conformanceTarget,
      totalViolations: result.totalViolations,
      violationsBySeverity: {
        critical: result.criticalCount,
        serious: result.seriousCount,
        moderate: result.moderateCount,
        minor: result.minorCount,
      },
      violations: result.violations,
      lighthouseScore: result.lighthouseScore,
      scanDurationMs: result.scanDurationMs,
      error: result.error,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/scans/:id/compare/:otherId — comparison between two scans
router.get('/:id/compare/:otherId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, otherId } = req.params;

    const [beforeScan, afterScan] = await Promise.all([
      prisma.scanResult.findUnique({ where: { id }, include: { violations: true } }),
      prisma.scanResult.findUnique({ where: { id: otherId }, include: { violations: true } }),
    ]);

    if (!beforeScan || !afterScan) {
      throw new AppError('One or both ScanResults not found', 404);
    }

    // Build rule sets for comparison
    const beforeRules = new Map(beforeScan.violations.map((v) => [v.ruleId, v]));
    const afterRules = new Map(afterScan.violations.map((v) => [v.ruleId, v]));

    const fixedRules = [...beforeRules.entries()]
      .filter(([ruleId]) => !afterRules.has(ruleId))
      .map(([, v]) => ({
        ruleId: v.ruleId,
        wcagCriterion: v.wcagCriterion,
        wcagCriterionName: v.wcagCriterionName,
        severity: v.severity,
        nodeCountBefore: v.nodeCount,
      }));

    const introducedRules = [...afterRules.entries()]
      .filter(([ruleId]) => !beforeRules.has(ruleId))
      .map(([, v]) => ({
        ruleId: v.ruleId,
        wcagCriterion: v.wcagCriterion,
        wcagCriterionName: v.wcagCriterionName,
        severity: v.severity,
        nodeCountAfter: v.nodeCount,
      }));

    const remainingRules = [...beforeRules.entries()]
      .filter(([ruleId]) => afterRules.has(ruleId))
      .map(([ruleId, v]) => ({
        ruleId: v.ruleId,
        wcagCriterion: v.wcagCriterion,
        wcagCriterionName: v.wcagCriterionName,
        severity: v.severity,
        nodeCountBefore: v.nodeCount,
        nodeCountAfter: afterRules.get(ruleId)!.nodeCount,
      }));

    const totalRulesChecked = 50;
    const passRateBefore = Math.max(
      0,
      Math.round(((totalRulesChecked - beforeScan.totalViolations) / totalRulesChecked) * 100),
    );
    const passRateAfter = Math.max(
      0,
      Math.round(((totalRulesChecked - afterScan.totalViolations) / totalRulesChecked) * 100),
    );

    res.json({
      beforeScanId: beforeScan.id,
      afterScanId: afterScan.id,
      beforeUrl: beforeScan.url,
      afterUrl: afterScan.url,
      beforeTimestamp: beforeScan.timestamp.toISOString(),
      afterTimestamp: afterScan.timestamp.toISOString(),
      violationsFixed: fixedRules.length,
      violationsIntroduced: introducedRules.length,
      violationsRemaining: remainingRules.length,
      totalBefore: beforeScan.totalViolations,
      totalAfter: afterScan.totalViolations,
      wcagPassRateBefore: passRateBefore,
      wcagPassRateAfter: passRateAfter,
      lighthouseScoreBefore: beforeScan.lighthouseScore,
      lighthouseScoreAfter: afterScan.lighthouseScore,
      severityBefore: {
        critical: beforeScan.criticalCount,
        serious: beforeScan.seriousCount,
        moderate: beforeScan.moderateCount,
        minor: beforeScan.minorCount,
      },
      severityAfter: {
        critical: afterScan.criticalCount,
        serious: afterScan.seriousCount,
        moderate: afterScan.moderateCount,
        minor: afterScan.minorCount,
      },
      fixedRules,
      remainingRules,
      introducedRules,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
