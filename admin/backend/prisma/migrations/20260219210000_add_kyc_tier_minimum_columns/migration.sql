-- Add minimumSingleMint and minimumSingleRedemption to kyc_tier_limits (required by bootstrap and limits).
ALTER TABLE "kyc_tier_limits" ADD COLUMN IF NOT EXISTS "minimumSingleMint" DECIMAL(20,2) NOT NULL DEFAULT 10;
ALTER TABLE "kyc_tier_limits" ADD COLUMN IF NOT EXISTS "minimumSingleRedemption" DECIMAL(20,2) NOT NULL DEFAULT 10;
