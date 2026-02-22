-- CreateTable
CREATE TABLE "fee_structures" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'v1',
    "processingFeeRate" DECIMAL(5,4) NOT NULL,
    "minimumFee" DECIMAL(20,2) NOT NULL,
    "maximumFee" DECIMAL(20,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" TIMESTAMP(3),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "fee_structures_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fee_structures_version_key" ON "fee_structures"("version");

-- CreateIndex
CREATE INDEX "fee_structures_isActive_idx" ON "fee_structures"("isActive");

-- CreateIndex
CREATE INDEX "fee_structures_effectiveFrom_idx" ON "fee_structures"("effectiveFrom");
