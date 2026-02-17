-- AlterTable
ALTER TABLE "LoginAttempt" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "ipAddress" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "ipAddress" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "refresh_tokens" ALTER COLUMN "ipAddress" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "signup_tokens" ALTER COLUMN "ipAddress" SET DATA TYPE TEXT;
