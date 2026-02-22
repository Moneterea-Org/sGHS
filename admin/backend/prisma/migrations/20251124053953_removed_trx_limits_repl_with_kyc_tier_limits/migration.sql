/*
  Warnings:

  - You are about to drop the column `cashIntensive` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `complianceStatus` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `dailySpent` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `dailyTransactionLimit` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `eddCompletedAt` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `eddNextReview` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `eddRequired` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `highRiskIndustry` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `internationalTrade` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `kycExpiresAt` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `kycRejectionReason` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `kycSubmittedAt` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `lastSanctionsCheck` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `limitsLastReset` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `monthlySpent` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyTransactionLimit` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `pepExposure` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `riskRating` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `sanctionsCheckStatus` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `singleTransactionLimit` on the `business_profiles` table. All the data in the column will be lost.
  - The `kycTier` column on the `business_profiles` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `transaction_limits` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "KycEntityType" AS ENUM ('INDIVIDUAL', 'BUSINESS');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "KycTier" ADD VALUE 'TIER_4';
ALTER TYPE "KycTier" ADD VALUE 'TIER_5';
ALTER TYPE "KycTier" ADD VALUE 'TIER_6';
ALTER TYPE "KycTier" ADD VALUE 'TIER_7';
ALTER TYPE "KycTier" ADD VALUE 'TIER_8';
ALTER TYPE "KycTier" ADD VALUE 'TIER_9';
ALTER TYPE "KycTier" ADD VALUE 'TIER_10';

-- DropForeignKey
ALTER TABLE "transaction_limits" DROP CONSTRAINT "transaction_limits_userId_fkey";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_currentKycId_fkey";

-- AlterTable
ALTER TABLE "business_profiles" DROP COLUMN "cashIntensive",
DROP COLUMN "complianceStatus",
DROP COLUMN "dailySpent",
DROP COLUMN "dailyTransactionLimit",
DROP COLUMN "eddCompletedAt",
DROP COLUMN "eddNextReview",
DROP COLUMN "eddRequired",
DROP COLUMN "highRiskIndustry",
DROP COLUMN "internationalTrade",
DROP COLUMN "kycExpiresAt",
DROP COLUMN "kycRejectionReason",
DROP COLUMN "kycSubmittedAt",
DROP COLUMN "lastSanctionsCheck",
DROP COLUMN "limitsLastReset",
DROP COLUMN "monthlySpent",
DROP COLUMN "monthlyTransactionLimit",
DROP COLUMN "pepExposure",
DROP COLUMN "riskRating",
DROP COLUMN "sanctionsCheckStatus",
DROP COLUMN "singleTransactionLimit",
ADD COLUMN     "currentKycId" TEXT,
DROP COLUMN "kycTier",
ADD COLUMN     "kycTier" "KycTier" NOT NULL DEFAULT 'TIER_1';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "cashIntensive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "complianceStatus" "ComplianceStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "currentKycType" "KycEntityType",
ADD COLUMN     "eddCompletedAt" TIMESTAMP(3),
ADD COLUMN     "eddNextReview" TIMESTAMP(3),
ADD COLUMN     "eddRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "highRiskIndustry" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "internationalTrade" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kycTierLimitId" TEXT;

-- DropTable
DROP TABLE "transaction_limits";

-- DropEnum
DROP TYPE "BusinessKycTier";

-- DropEnum
DROP TYPE "LimitsType";

-- CreateIndex
CREATE INDEX "users_currentKycType_idx" ON "users"("currentKycType");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_kycTierLimitId_fkey" FOREIGN KEY ("kycTierLimitId") REFERENCES "kyc_tier_limits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
