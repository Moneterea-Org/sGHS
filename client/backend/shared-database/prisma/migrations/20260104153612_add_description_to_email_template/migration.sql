-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "EmailTemplateType" ADD VALUE 'EMAIL_VERIFICATION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'NEW_LOGIN_ALERT';
ALTER TYPE "EmailTemplateType" ADD VALUE 'AUTH_OTP_CODE';
ALTER TYPE "EmailTemplateType" ADD VALUE 'AUTH_MAGIC_LINK';
ALTER TYPE "EmailTemplateType" ADD VALUE 'AUTH_DEVICE_VERIFY';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_SUBMISSION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_RESUBMISSION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_APPROVAL';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_REJECTION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_ACTION_REQUIRED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_STEP_COMPLETED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'KYC_STEP_FAILED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'BUSINESS_KYC_SUBMISSION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'BUSINESS_KYC_APPROVAL';
ALTER TYPE "EmailTemplateType" ADD VALUE 'BUSINESS_KYC_REJECTION';
ALTER TYPE "EmailTemplateType" ADD VALUE 'FIAT_DEPOSIT_RECEIVED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'MINT_SUCCESS';
ALTER TYPE "EmailTemplateType" ADD VALUE 'REDEMPTION_INITIATED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'FIAT_DISBURSED';
ALTER TYPE "EmailTemplateType" ADD VALUE 'MONTHLY_ATTESTATION';

-- AlterTable
ALTER TABLE "EmailTemplate" ADD COLUMN     "description" TEXT;
