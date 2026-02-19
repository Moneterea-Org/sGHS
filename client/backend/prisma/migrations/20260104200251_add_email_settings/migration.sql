-- CreateEnum
CREATE TYPE "EmailProviderType" AS ENUM ('resend', 'sendgrid', 'ses', 'mailgun', 'postmark');

-- CreateTable
CREATE TABLE "EmailProvider" (
    "id" TEXT NOT NULL,
    "provider" "EmailProviderType" NOT NULL,
    "apiKey" TEXT NOT NULL,
    "fromEmail" TEXT NOT NULL,
    "fromName" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "EmailProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailSettings" (
    "id" TEXT NOT NULL,
    "defaultProvider" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "securityEmail" TEXT NOT NULL,
    "providerAssignmentNotifications" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "providerAssignmentMarketing" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "providerAssignmentSecurityAlerts" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "providerAssignmentSystemUpdates" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "providerAssignmentTransactional" "EmailProviderType" NOT NULL DEFAULT 'resend',
    "brandingFrontendUrl" TEXT NOT NULL DEFAULT 'https://admin.sghs.so',
    "brandingEmailSignature" TEXT,
    "brandingCompanyName" TEXT NOT NULL DEFAULT 'Stable Ghana Cedis (sGHS)',
    "brandingCompanyLogo" TEXT,
    "brandingPrimaryColor" TEXT NOT NULL DEFAULT '#0066CC',
    "brandingSecondaryColor" TEXT NOT NULL DEFAULT '#00A86B',
    "preferencesEnableNotifications" BOOLEAN NOT NULL DEFAULT true,
    "preferencesEnableMarketing" BOOLEAN NOT NULL DEFAULT false,
    "preferencesEnableSecurityAlerts" BOOLEAN NOT NULL DEFAULT true,
    "preferencesEnableSystemUpdates" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "EmailSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EmailProvider_provider_idx" ON "EmailProvider"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "EmailProvider_provider_key" ON "EmailProvider"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "EmailSettings_id_key" ON "EmailSettings"("id");

-- AddForeignKey
ALTER TABLE "EmailProvider" ADD CONSTRAINT "EmailProvider_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailSettings" ADD CONSTRAINT "EmailSettings_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
