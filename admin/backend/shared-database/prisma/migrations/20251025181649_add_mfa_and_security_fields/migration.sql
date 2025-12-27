-- AlterTable
ALTER TABLE "staff" ADD COLUMN     "allowedIPs" TEXT[],
ADD COLUMN     "hardwareKeyId" TEXT,
ADD COLUMN     "lastIpAddress" TEXT,
ADD COLUMN     "lastLocationCity" TEXT,
ADD COLUMN     "lastLocationCountry" TEXT,
ADD COLUMN     "lastMfaVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "lastUserAgent" TEXT,
ADD COLUMN     "mfaEnforcedAt" TIMESTAMP(3),
ADD COLUMN     "totpBackupCodes" TEXT[],
ADD COLUMN     "totpSecret" TEXT;

-- CreateTable
CREATE TABLE "LoginAttempt" (
    "id" TEXT NOT NULL,
    "staffId" TEXT,
    "email" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT,
    "success" BOOLEAN NOT NULL,
    "failureReason" TEXT,
    "mfaUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LoginAttempt_email_idx" ON "LoginAttempt"("email");

-- CreateIndex
CREATE INDEX "LoginAttempt_ipAddress_idx" ON "LoginAttempt"("ipAddress");

-- CreateIndex
CREATE INDEX "LoginAttempt_createdAt_idx" ON "LoginAttempt"("createdAt");

-- CreateIndex
CREATE INDEX "LoginAttempt_staffId_idx" ON "LoginAttempt"("staffId");

-- AddForeignKey
ALTER TABLE "LoginAttempt" ADD CONSTRAINT "LoginAttempt_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
