-- AlterTable
ALTER TABLE "business_kyc_records" ADD COLUMN     "authorizedSignatoriesData" JSONB,
ADD COLUMN     "businessRegistrationNumber" TEXT,
ADD COLUMN     "businessType" "BusinessType",
ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "contactPhoneNumber" TEXT,
ADD COLUMN     "directorsData" JSONB,
ADD COLUMN     "operationalAddress" TEXT,
ADD COLUMN     "registeredAddress" TEXT,
ADD COLUMN     "shareholdersData" JSONB,
ADD COLUMN     "sourceOfFunds" TEXT,
ADD COLUMN     "taxIdentificationNumber" TEXT,
ALTER COLUMN "representativeProofOfAuthorityUrl" DROP NOT NULL;
