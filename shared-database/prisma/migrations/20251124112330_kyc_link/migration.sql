/*
  Warnings:

  - You are about to drop the column `kycTierLimitId` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `kycTierLimitId` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[tier]` on the table `kyc_tier_limits` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "business_profiles" DROP CONSTRAINT "business_profiles_kycTierLimitId_fkey";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_kycTierLimitId_fkey";

-- DropIndex
DROP INDEX "kyc_tier_limits_tier_idx";

-- DropIndex
DROP INDEX "kyc_tier_limits_tier_isActive_key";

-- AlterTable
ALTER TABLE "business_profiles" DROP COLUMN "kycTierLimitId";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "kycTierLimitId";

-- CreateIndex
CREATE UNIQUE INDEX "kyc_tier_limits_tier_key" ON "kyc_tier_limits"("tier");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_kycTier_fkey" FOREIGN KEY ("kycTier") REFERENCES "kyc_tier_limits"("tier") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_kycTier_fkey" FOREIGN KEY ("kycTier") REFERENCES "kyc_tier_limits"("tier") ON DELETE RESTRICT ON UPDATE CASCADE;
