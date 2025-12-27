/*
  Warnings:

  - You are about to drop the column `token` on the `refresh_tokens` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[tokenHash]` on the table `refresh_tokens` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `tokenHash` to the `refresh_tokens` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `refresh_tokens` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `type` on the `staff_documents` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "KycTier" AS ENUM ('TIER_1', 'TIER_2', 'TIER_3');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('STANDARD', 'BUSINESS');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_ACTIVATION', 'CLOSED', 'DORMANT');

-- CreateEnum
CREATE TYPE "RiskRating" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'PROHIBITED');

-- CreateEnum
CREATE TYPE "CheckStatus" AS ENUM ('PENDING', 'CLEAR', 'MATCH', 'FALSE_POSITIVE', 'UNDER_REVIEW', 'BLOCKED');

-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('SOLE_PROPRIETORSHIP', 'PARTNERSHIP', 'LIMITED_LIABILITY', 'PUBLIC_LIMITED_COMPANY', 'BRANCH_OF_FOREIGN_COMPANY', 'EXTERNAL_COMPANY', 'NGO', 'COOPERATIVE', 'TRUST', 'ASSOCIATION');

-- CreateEnum
CREATE TYPE "RegistrationType" AS ENUM ('COMPANIES_ACT_2019', 'COMPANIES_ACT_1963', 'INCORPORATED_TRUSTEES', 'BUSINESS_NAME_REGISTRATION', 'EXTERNAL_COMPANY');

-- CreateEnum
CREATE TYPE "BusinessCategory" AS ENUM ('FINTECH', 'E_COMMERCE', 'RETAIL', 'WHOLESALE', 'MANUFACTURING', 'SERVICES', 'HOSPITALITY', 'AGRICULTURE', 'REAL_ESTATE', 'HEALTHCARE', 'EDUCATION', 'TRANSPORT_LOGISTICS', 'PROFESSIONAL_SERVICES', 'CONSTRUCTION', 'TECHNOLOGY', 'OTHER');

-- CreateEnum
CREATE TYPE "BusinessKycTier" AS ENUM ('TIER_1', 'TIER_2', 'TIER_3', 'TIER_4');

-- CreateEnum
CREATE TYPE "ComplianceStatus" AS ENUM ('PENDING', 'COMPLIANT', 'NON_COMPLIANT', 'UNDER_REVIEW', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "FiatAccountType" AS ENUM ('BANK', 'MOMO');

-- CreateEnum
CREATE TYPE "TransactionDirection" AS ENUM ('INBOUND', 'OUTBOUND', 'INTERNAL');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'PROCESSING', 'CONFIRMED', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'AWAITING_PAYMENT');

-- CreateEnum
CREATE TYPE "DepositStatus" AS ENUM ('PENDING', 'AWAITING_PAYMENT', 'PAYMENT_RECEIVED', 'MINTING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "WithdrawalStatus" AS ENUM ('PENDING', 'PENDING_APPROVAL', 'APPROVED', 'BURNING', 'BURNED', 'PAYOUT_INITIATED', 'COMPLETED', 'FAILED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'MOBILE_MONEY', 'CARD');

-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VerificationStepStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('PASSPORT', 'DRIVERS_LICENSE', 'NATIONAL_ID', 'RESIDENCE_PERMIT');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'MINT', 'BURN', 'FEE', 'REFUND', 'ADJUSTMENT');

-- DropForeignKey
ALTER TABLE "public"."LoginAttempt" DROP CONSTRAINT "LoginAttempt_staffId_fkey";

-- DropForeignKey
ALTER TABLE "public"."audit_logs" DROP CONSTRAINT "audit_logs_staffId_fkey";

-- DropForeignKey
ALTER TABLE "public"."refresh_tokens" DROP CONSTRAINT "refresh_tokens_staffId_fkey";

-- DropIndex
DROP INDEX "public"."LoginAttempt_staffId_idx";

-- DropIndex
DROP INDEX "public"."audit_logs_staffId_idx";

-- DropIndex
DROP INDEX "public"."refresh_tokens_staffId_idx";

-- DropIndex
DROP INDEX "public"."refresh_tokens_token_idx";

-- DropIndex
DROP INDEX "public"."refresh_tokens_token_key";

-- AlterTable
ALTER TABLE "LoginAttempt" ADD COLUMN     "userId" TEXT;

-- AlterTable
ALTER TABLE "RecentActivity" ADD COLUMN     "userId" TEXT;

-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "businessProfileId" TEXT,
ADD COLUMN     "userId" TEXT,
ALTER COLUMN "staffId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "refresh_tokens" DROP COLUMN "token",
ADD COLUMN     "lastUsedAt" TIMESTAMP(3),
ADD COLUMN     "tokenHash" TEXT NOT NULL,
ADD COLUMN     "userAgent" TEXT,
ADD COLUMN     "userId" TEXT NOT NULL,
ALTER COLUMN "staffId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "staff_documents" DROP COLUMN "type",
ADD COLUMN     "type" "DocumentType" NOT NULL;

-- DropEnum
DROP TYPE "public"."document_type";

-- CreateTable
CREATE TABLE "PaymentAccount" (
    "id" TEXT NOT NULL,
    "type" "PaymentMethod" NOT NULL,
    "provider" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "instructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password" TEXT NOT NULL,
    "accountPicture" JSONB,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "type" "AccountType" NOT NULL DEFAULT 'STANDARD',
    "currentKycId" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "middleName" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "nationality" TEXT,
    "gender" TEXT,
    "ghanaCardNumber" TEXT,
    "ghanaCardVerified" BOOLEAN NOT NULL DEFAULT false,
    "niaBiometricVerified" BOOLEAN NOT NULL DEFAULT false,
    "businessName" TEXT,
    "kycStatus" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "kycTier" "KycTier" NOT NULL DEFAULT 'TIER_1',
    "kycVerifiedAt" TIMESTAMP(3),
    "kycExpiresAt" TIMESTAMP(3),
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "blacklisted" BOOLEAN NOT NULL DEFAULT false,
    "blacklistedReason" TEXT,
    "blacklistedAt" TIMESTAMP(3),
    "passwordChangedAt" TIMESTAMP(3),
    "passwordHistory" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "totpSecretEncrypted" TEXT,
    "totpSecretIV" TEXT,
    "totpSecretKeyVersion" INTEGER NOT NULL DEFAULT 1,
    "totpBackupCodes" JSONB,
    "mfaEnforcedAt" TIMESTAMP(3),
    "lastMfaVerifiedAt" TIMESTAMP(3),
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "lastFailedLoginAt" TIMESTAMP(3),
    "accountLocked" BOOLEAN NOT NULL DEFAULT false,
    "accountLockedAt" TIMESTAMP(3),
    "accountLockedUntil" TIMESTAMP(3),
    "passwordResetToken" TEXT,
    "passwordResetExpiry" TIMESTAMP(3),
    "lastPasswordResetRequest" TIMESTAMP(3),
    "passwordResetCount" INTEGER NOT NULL DEFAULT 0,
    "lastLogin" TIMESTAMP(3),
    "lastIpAddress" TEXT,
    "lastUserAgent" TEXT,
    "lastLoginPlatform" TEXT,
    "deviceFingerprint" TEXT,
    "lastLocationCountry" TEXT,
    "lastLocationCity" TEXT,
    "maxConcurrentSessions" INTEGER NOT NULL DEFAULT 3,
    "dailyTransactionLimit" DECIMAL(18,2) NOT NULL DEFAULT 300,
    "monthlyTransactionLimit" DECIMAL(18,2) NOT NULL DEFAULT 9000,
    "singleTransactionLimit" DECIMAL(18,2) NOT NULL DEFAULT 300,
    "dailySpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlySpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "limitsLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "preferredCurrency" TEXT NOT NULL DEFAULT 'GHS',
    "timezone" TEXT DEFAULT 'Africa/Accra',
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "smsNotifications" BOOLEAN NOT NULL DEFAULT true,
    "pushNotifications" BOOLEAN NOT NULL DEFAULT true,
    "consentToMarketing" BOOLEAN NOT NULL DEFAULT false,
    "termsAccepted" BOOLEAN NOT NULL,
    "termsAcceptedAt" TIMESTAMP(3),
    "termsVersion" TEXT,
    "privacyPolicyAccepted" BOOLEAN NOT NULL,
    "privacyPolicyAcceptedAt" TIMESTAMP(3),
    "privacyPolicyVersion" TEXT,
    "totalLogins" INTEGER NOT NULL DEFAULT 0,
    "averageSessionDuration" INTEGER,
    "lifetimeValue" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "engagementScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "referralCode" TEXT,
    "referredBy" TEXT,
    "referralRewardedAt" TIMESTAMP(3),
    "totalReferrals" INTEGER NOT NULL DEFAULT 0,
    "riskScore" INTEGER NOT NULL DEFAULT 0,
    "riskRating" "RiskRating" NOT NULL DEFAULT 'LOW',
    "lastRiskAssessment" TIMESTAMP(3),
    "nextRiskReview" TIMESTAMP(3),
    "isPoliticallyExposed" BOOLEAN NOT NULL DEFAULT false,
    "isPepRelative" BOOLEAN NOT NULL DEFAULT false,
    "sanctionsCheckStatus" "CheckStatus" NOT NULL DEFAULT 'CLEAR',
    "lastSanctionsCheck" TIMESTAMP(3),
    "watchlistMatch" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    "deactivatedAt" TIMESTAMP(3),
    "deactivatedBy" TEXT,
    "deactivationReason" TEXT,
    "profileCompleteness" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "tradingName" TEXT,
    "legalName" TEXT NOT NULL,
    "accountPicture" JSONB,
    "businessType" "BusinessType" NOT NULL,
    "businessCategory" "BusinessCategory" NOT NULL,
    "industry" TEXT NOT NULL,
    "industryCode" TEXT,
    "businessDescription" TEXT NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "registrationType" "RegistrationType" NOT NULL,
    "registrationDate" TIMESTAMP(3) NOT NULL,
    "registrationCountry" TEXT NOT NULL DEFAULT 'Ghana',
    "registrationAuthority" TEXT NOT NULL DEFAULT 'Registrar General''s Department',
    "tinNumber" TEXT,
    "vatNumber" TEXT,
    "socialSecurityNumber" TEXT,
    "tradingLicenseNumber" TEXT,
    "tradingLicenseExpiry" TIMESTAMP(3),
    "sectorLicenseNumber" TEXT,
    "sectorLicenseExpiry" TIMESTAMP(3),
    "yearEstablished" INTEGER NOT NULL,
    "numberOfEmployees" TEXT,
    "annualRevenue" TEXT,
    "annualRevenueAmount" DECIMAL(18,2),
    "businessEmail" TEXT NOT NULL,
    "businessPhone" TEXT NOT NULL,
    "businessMobile" TEXT,
    "websiteUrl" TEXT,
    "registeredAddress" TEXT NOT NULL,
    "registeredCity" TEXT NOT NULL,
    "registeredRegion" TEXT NOT NULL,
    "registeredPostalCode" TEXT,
    "registeredCountry" TEXT NOT NULL DEFAULT 'Ghana',
    "registeredGPSAddress" TEXT,
    "operatingAddress" TEXT,
    "operatingCity" TEXT,
    "operatingRegion" TEXT,
    "operatingPostalCode" TEXT,
    "operatingGPSAddress" TEXT,
    "bankAccounts" JSONB,
    "mobileMoney" JSONB,
    "directors" JSONB NOT NULL,
    "numberOfDirectors" INTEGER NOT NULL,
    "beneficialOwners" JSONB NOT NULL,
    "numberOfUBOs" INTEGER NOT NULL,
    "shareholders" JSONB,
    "kycStatus" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "kycTier" "BusinessKycTier" NOT NULL DEFAULT 'TIER_1',
    "kycSubmittedAt" TIMESTAMP(3),
    "kycVerifiedAt" TIMESTAMP(3),
    "kycExpiresAt" TIMESTAMP(3),
    "kycRejectionReason" TEXT,
    "registrationVerified" BOOLEAN NOT NULL DEFAULT false,
    "directorKycComplete" BOOLEAN NOT NULL DEFAULT false,
    "uboKycComplete" BOOLEAN NOT NULL DEFAULT false,
    "addressVerified" BOOLEAN NOT NULL DEFAULT false,
    "businessActivityVerified" BOOLEAN NOT NULL DEFAULT false,
    "riskRating" "RiskRating" NOT NULL DEFAULT 'MEDIUM',
    "complianceStatus" "ComplianceStatus" NOT NULL DEFAULT 'PENDING',
    "eddRequired" BOOLEAN NOT NULL DEFAULT false,
    "eddCompletedAt" TIMESTAMP(3),
    "eddNextReview" TIMESTAMP(3),
    "sanctionsCheckStatus" "CheckStatus" NOT NULL DEFAULT 'PENDING',
    "lastSanctionsCheck" TIMESTAMP(3),
    "pepExposure" BOOLEAN NOT NULL DEFAULT false,
    "highRiskIndustry" BOOLEAN NOT NULL DEFAULT false,
    "cashIntensive" BOOLEAN NOT NULL DEFAULT false,
    "internationalTrade" BOOLEAN NOT NULL DEFAULT false,
    "dailyTransactionLimit" DECIMAL(18,2) NOT NULL,
    "monthlyTransactionLimit" DECIMAL(18,2) NOT NULL,
    "singleTransactionLimit" DECIMAL(18,2) NOT NULL,
    "dailySpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlySpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "limitsLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "AccountStatus" NOT NULL DEFAULT 'PENDING_ACTIVATION',
    "blacklisted" BOOLEAN NOT NULL DEFAULT false,
    "blacklistedReason" TEXT,
    "blacklistedAt" TIMESTAMP(3),
    "requiresApproval" BOOLEAN NOT NULL DEFAULT true,
    "approvalThreshold" DECIMAL(18,2),
    "multiSigEnabled" BOOLEAN NOT NULL DEFAULT false,
    "requiredSignatures" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "verifiedBy" TEXT,

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "blockchain" TEXT,
    "address" TEXT NOT NULL,
    "encryptedPrivateKey" TEXT NOT NULL,
    "encryptedMnemonic" TEXT NOT NULL,
    "totalBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "primaryChainId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFrozen" BOOLEAN NOT NULL DEFAULT false,
    "label" TEXT,
    "description" TEXT,
    "lastBalanceSync" TIMESTAMP(3),
    "lastTransactionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "businessProfileId" TEXT,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_chain_balances" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "chainName" TEXT NOT NULL,
    "nativeBalance" DECIMAL(30,18) NOT NULL DEFAULT 0,
    "tokenBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSync" TIMESTAMP(3),
    "lastTxAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallet_chain_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fiat_accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "FiatAccountType" NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isFrozen" BOOLEAN NOT NULL DEFAULT false,
    "label" TEXT,
    "description" TEXT,
    "metadata" JSONB,
    "verifiedAt" TIMESTAMP(3),
    "verificationMethod" TEXT,
    "lastTransactionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "businessProfileId" TEXT,

    CONSTRAINT "fiat_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "userId" TEXT,
    "type" "TransactionType" NOT NULL,
    "direction" "TransactionDirection" NOT NULL,
    "amount" DECIMAL(30,8) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'sGHS',
    "amountInUSD" DECIMAL(18,2),
    "exchangeRate" DECIMAL(18,8),
    "fromAddress" TEXT,
    "toAddress" TEXT,
    "tokenAddress" TEXT,
    "tokenSymbol" TEXT,
    "tokenDecimals" INTEGER,
    "chainId" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "blockNumber" INTEGER,
    "blockHash" TEXT,
    "gasUsed" TEXT,
    "gasPrice" TEXT,
    "gasFee" DECIMAL(18,8),
    "platformFee" DECIMAL(18,2),
    "totalFee" DECIMAL(18,2),
    "description" TEXT,
    "reference" TEXT,
    "metadata" JSONB,
    "counterpartyUserId" TEXT,
    "counterpartyName" TEXT,
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "fiatAccountId" TEXT,
    "businessProfileId" TEXT,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deposit_transactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fiatAccountId" TEXT NOT NULL,
    "walletId" TEXT,
    "fiatAmount" DECIMAL(18,2) NOT NULL,
    "fiatCurrency" TEXT NOT NULL DEFAULT 'GHS',
    "cryptoAmount" DECIMAL(30,2),
    "exchangeRate" DECIMAL(18,8),
    "processingFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(18,2) NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentReference" TEXT,
    "status" "DepositStatus" NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "txHash" TEXT,
    "chainId" TEXT,
    "blockNumber" INTEGER,
    "metadata" JSONB,
    "description" TEXT,
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),
    "mintedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deposit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "withdrawal_transactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "fiatAccountId" TEXT NOT NULL,
    "cryptoAmount" DECIMAL(30,2) NOT NULL,
    "fiatAmount" DECIMAL(18,2) NOT NULL,
    "fiatCurrency" TEXT NOT NULL DEFAULT 'GHS',
    "exchangeRate" DECIMAL(18,8) NOT NULL,
    "processingFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "gasFee" DECIMAL(18,8),
    "totalFee" DECIMAL(18,2) NOT NULL,
    "withdrawalMethod" "PaymentMethod" NOT NULL,
    "status" "WithdrawalStatus" NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "txHash" TEXT,
    "chainId" TEXT NOT NULL,
    "blockNumber" INTEGER,
    "payoutReference" TEXT,
    "payoutProvider" TEXT,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "description" TEXT,
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "burnedAt" TIMESTAMP(3),
    "payoutInitiatedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "withdrawal_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fiat_account_transactions" (
    "id" TEXT NOT NULL,
    "fiatAccountId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "paymentMethod" "PaymentMethod",
    "balanceBefore" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(18,2) NOT NULL,
    "reference" TEXT NOT NULL,
    "description" TEXT,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "businessProfileId" TEXT,

    CONSTRAINT "fiat_account_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kyc_verifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "middleName" TEXT,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "nationality" TEXT NOT NULL,
    "idType" "DocumentType" NOT NULL,
    "idNumber" TEXT NOT NULL,
    "idExpiryDate" TIMESTAMP(3),
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "documentFrontUrl" TEXT NOT NULL,
    "documentBackUrl" TEXT,
    "selfieUrl" TEXT NOT NULL,
    "overallStatus" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "overallProgress" INTEGER NOT NULL DEFAULT 0,
    "rejectionReason" TEXT,
    "documentValidationStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "documentValidationCompletedAt" TIMESTAMP(3),
    "faceMatchStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "faceMatchCompletedAt" TIMESTAMP(3),
    "sanctionsScreeningStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "sanctionsScreeningCompletedAt" TIMESTAMP(3),
    "addressValidationStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "addressValidationCompletedAt" TIMESTAMP(3),
    "riskScoringStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "riskScoringCompletedAt" TIMESTAMP(3),
    "riskScore" TEXT,
    "approvalAuditStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "approvalAuditCompletedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,

    CONSTRAINT "kyc_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_kyc_records" (
    "id" TEXT NOT NULL,
    "businessProfileId" TEXT NOT NULL,
    "certificateOfIncorporationUrl" TEXT NOT NULL,
    "taxCertificateUrl" TEXT NOT NULL,
    "articlesOfAssociationUrl" TEXT,
    "tradingLicenseUrl" TEXT,
    "sectorLicenseUrl" TEXT,
    "proofOfBusinessAddressUrl" TEXT NOT NULL,
    "utilityBillUrl" TEXT,
    "bankStatementUrl" TEXT,
    "boardResolutionUrl" TEXT,
    "shareholderRegisterUrl" TEXT,
    "representativeName" TEXT NOT NULL,
    "representativePosition" TEXT NOT NULL,
    "representativeIdType" TEXT NOT NULL,
    "representativeIdNumber" TEXT NOT NULL,
    "representativeIdFrontUrl" TEXT NOT NULL,
    "representativeIdBackUrl" TEXT,
    "representativeProofOfAuthorityUrl" TEXT NOT NULL,
    "beneficialOwnersData" JSONB NOT NULL,
    "businessRegistrationStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "businessRegistrationCompletedAt" TIMESTAMP(3),
    "registrationVerified" BOOLEAN NOT NULL DEFAULT false,
    "companyDocumentsStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "companyDocumentsCompletedAt" TIMESTAMP(3),
    "documentsVerified" BOOLEAN NOT NULL DEFAULT false,
    "directorsKycStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "directorsKycCompletedAt" TIMESTAMP(3),
    "directorKycComplete" BOOLEAN NOT NULL DEFAULT false,
    "uboVerificationStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "uboVerificationCompletedAt" TIMESTAMP(3),
    "uboKycComplete" BOOLEAN NOT NULL DEFAULT false,
    "businessAddressStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "businessAddressCompletedAt" TIMESTAMP(3),
    "addressVerified" BOOLEAN NOT NULL DEFAULT false,
    "sanctionsScreeningStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "sanctionsScreeningCompletedAt" TIMESTAMP(3),
    "sanctionsClean" BOOLEAN NOT NULL DEFAULT false,
    "businessActivityStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "businessActivityCompletedAt" TIMESTAMP(3),
    "activityVerified" BOOLEAN NOT NULL DEFAULT false,
    "riskAssessmentStatus" "VerificationStepStatus" NOT NULL DEFAULT 'PENDING',
    "riskAssessmentCompletedAt" TIMESTAMP(3),
    "riskScore" TEXT,
    "overallStatus" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "overallProgress" INTEGER NOT NULL DEFAULT 0,
    "rejectionReason" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,

    CONSTRAINT "business_kyc_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reserve_accounts" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "balance" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reserve_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "deviceFingerprint" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "terminatedAt" TIMESTAMP(3),
    "terminationReason" TEXT,
    "metadata" JSONB,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MfaSession" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE INDEX "PaymentAccount_type_isActive_idx" ON "PaymentAccount"("type", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_currentKycId_key" ON "users"("currentKycId");

-- CreateIndex
CREATE UNIQUE INDEX "users_ghanaCardNumber_key" ON "users"("ghanaCardNumber");

-- CreateIndex
CREATE UNIQUE INDEX "users_passwordResetToken_key" ON "users"("passwordResetToken");

-- CreateIndex
CREATE UNIQUE INDEX "users_referralCode_key" ON "users"("referralCode");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_ghanaCardNumber_idx" ON "users"("ghanaCardNumber");

-- CreateIndex
CREATE INDEX "users_kycStatus_idx" ON "users"("kycStatus");

-- CreateIndex
CREATE INDEX "users_kycTier_idx" ON "users"("kycTier");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_blacklisted_idx" ON "users"("blacklisted");

-- CreateIndex
CREATE INDEX "users_riskRating_idx" ON "users"("riskRating");

-- CreateIndex
CREATE INDEX "users_isPoliticallyExposed_idx" ON "users"("isPoliticallyExposed");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");

-- CreateIndex
CREATE INDEX "users_referralCode_idx" ON "users"("referralCode");

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_userId_key" ON "business_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_registrationNumber_key" ON "business_profiles"("registrationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_tinNumber_key" ON "business_profiles"("tinNumber");

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_vatNumber_key" ON "business_profiles"("vatNumber");

-- CreateIndex
CREATE INDEX "business_profiles_userId_idx" ON "business_profiles"("userId");

-- CreateIndex
CREATE INDEX "business_profiles_registrationNumber_idx" ON "business_profiles"("registrationNumber");

-- CreateIndex
CREATE INDEX "business_profiles_tinNumber_idx" ON "business_profiles"("tinNumber");

-- CreateIndex
CREATE INDEX "business_profiles_kycStatus_idx" ON "business_profiles"("kycStatus");

-- CreateIndex
CREATE INDEX "business_profiles_status_idx" ON "business_profiles"("status");

-- CreateIndex
CREATE INDEX "business_profiles_businessType_idx" ON "business_profiles"("businessType");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_key" ON "wallets"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_address_key" ON "wallets"("address");

-- CreateIndex
CREATE INDEX "wallets_userId_idx" ON "wallets"("userId");

-- CreateIndex
CREATE INDEX "wallets_address_idx" ON "wallets"("address");

-- CreateIndex
CREATE INDEX "wallet_chain_balances_walletId_idx" ON "wallet_chain_balances"("walletId");

-- CreateIndex
CREATE INDEX "wallet_chain_balances_chainId_idx" ON "wallet_chain_balances"("chainId");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_chain_balances_walletId_chainId_key" ON "wallet_chain_balances"("walletId", "chainId");

-- CreateIndex
CREATE INDEX "fiat_accounts_userId_idx" ON "fiat_accounts"("userId");

-- CreateIndex
CREATE INDEX "fiat_accounts_userId_type_isDefault_idx" ON "fiat_accounts"("userId", "type", "isDefault");

-- CreateIndex
CREATE INDEX "fiat_accounts_userId_isActive_idx" ON "fiat_accounts"("userId", "isActive");

-- CreateIndex
CREATE INDEX "fiat_accounts_accountNumber_idx" ON "fiat_accounts"("accountNumber");

-- CreateIndex
CREATE INDEX "fiat_accounts_type_idx" ON "fiat_accounts"("type");

-- CreateIndex
CREATE UNIQUE INDEX "fiat_accounts_userId_accountNumber_type_key" ON "fiat_accounts"("userId", "accountNumber", "type");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_txHash_key" ON "transactions"("txHash");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_reference_key" ON "transactions"("reference");

-- CreateIndex
CREATE INDEX "transactions_walletId_idx" ON "transactions"("walletId");

-- CreateIndex
CREATE INDEX "transactions_userId_idx" ON "transactions"("userId");

-- CreateIndex
CREATE INDEX "transactions_chainId_idx" ON "transactions"("chainId");

-- CreateIndex
CREATE INDEX "transactions_txHash_idx" ON "transactions"("txHash");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "transactions"("status");

-- CreateIndex
CREATE INDEX "transactions_type_idx" ON "transactions"("type");

-- CreateIndex
CREATE INDEX "transactions_createdAt_idx" ON "transactions"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "transactions_userId_status_idx" ON "transactions"("userId", "status");

-- CreateIndex
CREATE INDEX "transactions_reference_idx" ON "transactions"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "deposit_transactions_paymentReference_key" ON "deposit_transactions"("paymentReference");

-- CreateIndex
CREATE UNIQUE INDEX "deposit_transactions_txHash_key" ON "deposit_transactions"("txHash");

-- CreateIndex
CREATE INDEX "deposit_transactions_userId_idx" ON "deposit_transactions"("userId");

-- CreateIndex
CREATE INDEX "deposit_transactions_fiatAccountId_idx" ON "deposit_transactions"("fiatAccountId");

-- CreateIndex
CREATE INDEX "deposit_transactions_status_idx" ON "deposit_transactions"("status");

-- CreateIndex
CREATE INDEX "deposit_transactions_createdAt_idx" ON "deposit_transactions"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "deposit_transactions_paymentReference_idx" ON "deposit_transactions"("paymentReference");

-- CreateIndex
CREATE UNIQUE INDEX "withdrawal_transactions_txHash_key" ON "withdrawal_transactions"("txHash");

-- CreateIndex
CREATE UNIQUE INDEX "withdrawal_transactions_payoutReference_key" ON "withdrawal_transactions"("payoutReference");

-- CreateIndex
CREATE INDEX "withdrawal_transactions_userId_idx" ON "withdrawal_transactions"("userId");

-- CreateIndex
CREATE INDEX "withdrawal_transactions_walletId_idx" ON "withdrawal_transactions"("walletId");

-- CreateIndex
CREATE INDEX "withdrawal_transactions_fiatAccountId_idx" ON "withdrawal_transactions"("fiatAccountId");

-- CreateIndex
CREATE INDEX "withdrawal_transactions_status_idx" ON "withdrawal_transactions"("status");

-- CreateIndex
CREATE INDEX "withdrawal_transactions_createdAt_idx" ON "withdrawal_transactions"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "withdrawal_transactions_payoutReference_idx" ON "withdrawal_transactions"("payoutReference");

-- CreateIndex
CREATE INDEX "fiat_account_transactions_fiatAccountId_idx" ON "fiat_account_transactions"("fiatAccountId");

-- CreateIndex
CREATE INDEX "fiat_account_transactions_userId_idx" ON "fiat_account_transactions"("userId");

-- CreateIndex
CREATE INDEX "fiat_account_transactions_reference_idx" ON "fiat_account_transactions"("reference");

-- CreateIndex
CREATE INDEX "fiat_account_transactions_status_idx" ON "fiat_account_transactions"("status");

-- CreateIndex
CREATE INDEX "fiat_account_transactions_type_idx" ON "fiat_account_transactions"("type");

-- CreateIndex
CREATE INDEX "kyc_verifications_userId_idx" ON "kyc_verifications"("userId");

-- CreateIndex
CREATE INDEX "kyc_verifications_overallStatus_idx" ON "kyc_verifications"("overallStatus");

-- CreateIndex
CREATE UNIQUE INDEX "business_kyc_records_businessProfileId_key" ON "business_kyc_records"("businessProfileId");

-- CreateIndex
CREATE INDEX "business_kyc_records_businessProfileId_idx" ON "business_kyc_records"("businessProfileId");

-- CreateIndex
CREATE INDEX "business_kyc_records_overallStatus_idx" ON "business_kyc_records"("overallStatus");

-- CreateIndex
CREATE UNIQUE INDEX "reserve_accounts_accountNumber_key" ON "reserve_accounts"("accountNumber");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "sessions_isActive_idx" ON "sessions"("isActive");

-- CreateIndex
CREATE INDEX "sessions_ipAddress_idx" ON "sessions"("ipAddress");

-- CreateIndex
CREATE UNIQUE INDEX "MfaSession_id_key" ON "MfaSession"("id");

-- CreateIndex
CREATE INDEX "MfaSession_userId_idx" ON "MfaSession"("userId");

-- CreateIndex
CREATE INDEX "LoginAttempt_userId_idx" ON "LoginAttempt"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");

-- CreateIndex
CREATE INDEX "staff_documents_type_idx" ON "staff_documents"("type");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_currentKycId_fkey" FOREIGN KEY ("currentKycId") REFERENCES "kyc_verifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_referredBy_fkey" FOREIGN KEY ("referredBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_chain_balances" ADD CONSTRAINT "wallet_chain_balances_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_accounts" ADD CONSTRAINT "fiat_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_accounts" ADD CONSTRAINT "fiat_accounts_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_fiatAccountId_fkey" FOREIGN KEY ("fiatAccountId") REFERENCES "fiat_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_fiatAccountId_fkey" FOREIGN KEY ("fiatAccountId") REFERENCES "fiat_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawal_transactions" ADD CONSTRAINT "withdrawal_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawal_transactions" ADD CONSTRAINT "withdrawal_transactions_fiatAccountId_fkey" FOREIGN KEY ("fiatAccountId") REFERENCES "fiat_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_account_transactions" ADD CONSTRAINT "fiat_account_transactions_fiatAccountId_fkey" FOREIGN KEY ("fiatAccountId") REFERENCES "fiat_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_account_transactions" ADD CONSTRAINT "fiat_account_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_account_transactions" ADD CONSTRAINT "fiat_account_transactions_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kyc_verifications" ADD CONSTRAINT "kyc_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_kyc_records" ADD CONSTRAINT "business_kyc_records_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoginAttempt" ADD CONSTRAINT "LoginAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoginAttempt" ADD CONSTRAINT "LoginAttempt_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecentActivity" ADD CONSTRAINT "RecentActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaSession" ADD CONSTRAINT "MfaSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
