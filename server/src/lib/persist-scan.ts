import type { PrismaClient } from '@prisma/client';
import type { ScanResult as ScannerOutput, Violation } from '@accessiq/types';

/**
 * Persists a scanner result and its violations atomically.
 * Shared by the background scan job, the quick scan endpoint and the seeder.
 */
export async function persistScanResult(
  prisma: PrismaClient,
  target: { id: string; url: string },
  scanOutput: ScannerOutput,
) {
  return prisma.$transaction(async (tx) => {
    const result = await tx.scanResult.create({
      data: {
        scanTargetId: target.id,
        url: target.url,
        tool: scanOutput.tool,
        wcagVersion: scanOutput.wcagVersion,
        conformanceTarget: scanOutput.conformanceTarget,
        totalViolations: scanOutput.totalViolations,
        criticalCount: scanOutput.violationsBySeverity.critical,
        seriousCount: scanOutput.violationsBySeverity.serious,
        moderateCount: scanOutput.violationsBySeverity.moderate,
        minorCount: scanOutput.violationsBySeverity.minor,
        scanDurationMs: scanOutput.scanDurationMs,
        error: scanOutput.error,
      },
    });

    if (scanOutput.violations.length > 0) {
      await tx.violation.createMany({
        data: scanOutput.violations.map((v: Violation) => ({
          scanResultId: result.id,
          ruleId: v.ruleId,
          wcagCriterion: v.wcagCriterion,
          wcagCriterionName: v.wcagCriterionName,
          gigwCheckpoint: v.gigwCheckpoint || null,
          principle: v.principle,
          severity: v.severity,
          description: v.description,
          helpUrl: v.helpUrl,
          selector: v.selector,
          htmlSnippet: v.htmlSnippet,
          nodeCount: v.nodeCount,
          remediation: v.remediation || null,
          suggestedFixSnippet: v.suggestedFixSnippet || null,
          userImpact: v.userImpact || null,
          effort: v.effort || null,
          wcagLevel: v.wcagLevel || 'AA',
        })),
      });
    }
    return result;
  });
}
