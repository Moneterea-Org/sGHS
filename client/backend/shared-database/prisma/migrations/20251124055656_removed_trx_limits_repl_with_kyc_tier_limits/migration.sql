-- AlterTable
ALTER TABLE "business_profiles" ADD COLUMN     "kycTierLimitId" TEXT;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_kycTierLimitId_fkey" FOREIGN KEY ("kycTierLimitId") REFERENCES "kyc_tier_limits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
