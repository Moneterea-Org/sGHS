-- CreateEnum (ReconciliationCheckType and ReconciliationStatus - no @@map in schema)
CREATE TYPE "ReconciliationCheckType" AS ENUM ('SUPPLY', 'INDEXER_LAG');

CREATE TYPE "ReconciliationStatus" AS ENUM ('MATCH', 'MISMATCH', 'HEALED', 'FAILED');

-- CreateTable
CREATE TABLE "reconciliation_runs" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "checkType" "ReconciliationCheckType" NOT NULL,
    "onchainValue" TEXT,
    "offchainValue" TEXT,
    "delta" TEXT,
    "status" "ReconciliationStatus" NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reconciliation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reconciliation_runs_chainId_idx" ON "reconciliation_runs"("chainId");

-- CreateIndex
CREATE INDEX "reconciliation_runs_checkType_idx" ON "reconciliation_runs"("checkType");

-- CreateIndex
CREATE INDEX "reconciliation_runs_status_idx" ON "reconciliation_runs"("status");

-- CreateIndex
CREATE INDEX "reconciliation_runs_detectedAt_idx" ON "reconciliation_runs"("detectedAt" DESC);
