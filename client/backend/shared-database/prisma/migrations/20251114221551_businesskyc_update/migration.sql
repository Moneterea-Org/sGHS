-- AlterTable
ALTER TABLE "business_kyc_records" ADD COLUMN     "legalEntityName" TEXT;

-- AlterTable
ALTER TABLE "kyc_verifications" ADD COLUMN     "proofOfAddressUrl" TEXT;
