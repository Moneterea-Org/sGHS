-- CreateTable
CREATE TABLE "cleanup_settings" (
    "id" TEXT NOT NULL,
    "loginAttemptsCron" TEXT NOT NULL DEFAULT '0 0 * * *',
    "auditLogsCron" TEXT NOT NULL DEFAULT '0 0 * * 0',
    "refreshTokensCron" TEXT NOT NULL DEFAULT '0 * * * *',
    "signupTokensCron" TEXT NOT NULL DEFAULT '0 1 * * *',
    "recentActivitiesCron" TEXT NOT NULL DEFAULT '0 3 * * *',
    "failedLoginResetCron" TEXT NOT NULL DEFAULT '0 */6 * * *',
    "passwordExpiryCron" TEXT NOT NULL DEFAULT '0 9 * * *',
    "orphanedDocumentsCron" TEXT NOT NULL DEFAULT '0 3 * * 6',
    "databaseOptimizeCron" TEXT NOT NULL DEFAULT '0 5 1 * *',
    "anonymizeStaffCron" TEXT NOT NULL DEFAULT '0 4 1 * *',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "cleanup_settings_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "cleanup_settings" ADD CONSTRAINT "cleanup_settings_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cleanup_settings" ADD CONSTRAINT "cleanup_settings_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Insert default settings
INSERT INTO "cleanup_settings" ("id", "createdBy")
SELECT
    'default',
    "id"
FROM "staff"
WHERE "roleId" IN (
    SELECT "id" FROM "role" WHERE "name" = 'Super Administrator' AND "type" = 'System'
)
LIMIT 1;