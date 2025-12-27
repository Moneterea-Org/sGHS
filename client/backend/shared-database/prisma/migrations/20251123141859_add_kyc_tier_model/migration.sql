-- CreateTable
CREATE TABLE "kyc_tier_limits" (
    "id" TEXT NOT NULL,
    "tier" "KycTier" NOT NULL,
    "singleTransaction" DECIMAL(20,2) NOT NULL,
    "dailyTransaction" DECIMAL(20,2) NOT NULL,
    "monthlyTransaction" DECIMAL(20,2) NOT NULL,
    "singleMint" DECIMAL(20,2) NOT NULL,
    "dailyMint" DECIMAL(20,2) NOT NULL,
    "monthlyMint" DECIMAL(20,2) NOT NULL,
    "singleWithdrawal" DECIMAL(20,2) NOT NULL,
    "dailyWithdrawal" DECIMAL(20,2) NOT NULL,
    "monthlyWithdrawal" DECIMAL(20,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kyc_tier_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kyc_tier_limits_tier_idx" ON "kyc_tier_limits"("tier");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_tier_limits_tier_isActive_key" ON "kyc_tier_limits"("tier", "isActive");
