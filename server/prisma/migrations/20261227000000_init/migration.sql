-- CreateTable
CREATE TABLE "ScanTarget" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "siteName" TEXT NOT NULL,
    "siteType" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanTarget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanResult" (
    "id" TEXT NOT NULL,
    "scanTargetId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "url" TEXT NOT NULL,
    "tool" TEXT NOT NULL DEFAULT 'axe-core',
    "wcagVersion" TEXT NOT NULL DEFAULT '2.2',
    "conformanceTarget" TEXT NOT NULL DEFAULT 'AA',
    "totalViolations" INTEGER NOT NULL,
    "criticalCount" INTEGER NOT NULL DEFAULT 0,
    "seriousCount" INTEGER NOT NULL DEFAULT 0,
    "moderateCount" INTEGER NOT NULL DEFAULT 0,
    "minorCount" INTEGER NOT NULL DEFAULT 0,
    "lighthouseScore" DOUBLE PRECISION,
    "scanDurationMs" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,

    CONSTRAINT "ScanResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Violation" (
    "id" TEXT NOT NULL,
    "scanResultId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "wcagCriterion" TEXT NOT NULL,
    "wcagCriterionName" TEXT NOT NULL,
    "gigwCheckpoint" TEXT,
    "principle" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "helpUrl" TEXT NOT NULL,
    "selector" TEXT NOT NULL,
    "htmlSnippet" TEXT NOT NULL,
    "nodeCount" INTEGER NOT NULL DEFAULT 1,
    "remediation" TEXT,
    "suggestedFixSnippet" TEXT,
    "userImpact" TEXT,
    "effort" TEXT,
    "wcagLevel" TEXT,

    CONSTRAINT "Violation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanJob" (
    "jobId" TEXT NOT NULL,
    "scanTargetId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "scanResultId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ScanJob_pkey" PRIMARY KEY ("jobId")
);

-- CreateTable
CREATE TABLE "FieldAuditReport" (
    "id" TEXT NOT NULL,
    "officeName" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "inspectorName" TEXT NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL,
    "scorePercent" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FieldAuditReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FieldAuditFinding" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "checklistItemId" TEXT NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "notes" TEXT,

    CONSTRAINT "FieldAuditFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FieldAuditPhoto" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "caption" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "dataUrl" TEXT NOT NULL,

    CONSTRAINT "FieldAuditPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'footer',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribedAt" TIMESTAMP(3),

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteScan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rootUrl" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "config" TEXT NOT NULL,
    "result" TEXT,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    "findingCount" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "SiteScan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScanTarget_url_key" ON "ScanTarget"("url");

-- CreateIndex
CREATE INDEX "ScanResult_scanTargetId_idx" ON "ScanResult"("scanTargetId");

-- CreateIndex
CREATE INDEX "ScanResult_timestamp_idx" ON "ScanResult"("timestamp");

-- CreateIndex
CREATE INDEX "Violation_scanResultId_idx" ON "Violation"("scanResultId");

-- CreateIndex
CREATE INDEX "Violation_ruleId_idx" ON "Violation"("ruleId");

-- CreateIndex
CREATE INDEX "Violation_severity_idx" ON "Violation"("severity");

-- CreateIndex
CREATE INDEX "Violation_principle_idx" ON "Violation"("principle");

-- CreateIndex
CREATE INDEX "ScanJob_scanTargetId_idx" ON "ScanJob"("scanTargetId");

-- CreateIndex
CREATE INDEX "FieldAuditFinding_reportId_idx" ON "FieldAuditFinding"("reportId");

-- CreateIndex
CREATE INDEX "FieldAuditPhoto_reportId_idx" ON "FieldAuditPhoto"("reportId");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- CreateIndex
CREATE INDEX "SiteScan_userId_createdAt_idx" ON "SiteScan"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SiteScan_host_idx" ON "SiteScan"("host");

-- AddForeignKey
ALTER TABLE "ScanResult" ADD CONSTRAINT "ScanResult_scanTargetId_fkey" FOREIGN KEY ("scanTargetId") REFERENCES "ScanTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Violation" ADD CONSTRAINT "Violation_scanResultId_fkey" FOREIGN KEY ("scanResultId") REFERENCES "ScanResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanJob" ADD CONSTRAINT "ScanJob_scanTargetId_fkey" FOREIGN KEY ("scanTargetId") REFERENCES "ScanTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FieldAuditFinding" ADD CONSTRAINT "FieldAuditFinding_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "FieldAuditReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FieldAuditPhoto" ADD CONSTRAINT "FieldAuditPhoto_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "FieldAuditReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Supabase exposes the public schema through its Data API. Enable RLS with no policies so the
-- anon/authenticated keys can't read or write these tables; the API server connects as the
-- database owner, which bypasses RLS.
ALTER TABLE "ScanTarget" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScanResult" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Violation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScanJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FieldAuditReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FieldAuditFinding" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FieldAuditPhoto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterSubscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteScan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
