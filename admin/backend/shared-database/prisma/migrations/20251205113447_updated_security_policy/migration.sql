-- AlterTable
ALTER TABLE "SecurityPolicy" ADD COLUMN     "accountLockDurationMinutes" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "autoUnlockAfterLockout" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "maxFailedLoginAttempts" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "minPasswordLength" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "notifyOnAccountLockout" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "passwordExpiryDays" INTEGER NOT NULL DEFAULT 90,
ADD COLUMN     "requireLowercase" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "requireNumber" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "requireSpecialChar" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "requireUppercase" BOOLEAN NOT NULL DEFAULT true;
