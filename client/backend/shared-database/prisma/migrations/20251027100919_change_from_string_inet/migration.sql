/*
  Warnings:

  - You are about to alter the column `ipAddress` on several tables. The data in that column will be cast from `Text` to `INET`.
  - Make sure all existing values are valid IP strings before running this migration.
*/

-- AlterTable
ALTER TABLE "LoginAttempt"
  ALTER COLUMN "ipAddress" TYPE INET USING "ipAddress"::INET;

-- AlterTable
ALTER TABLE "audit_logs"
  ALTER COLUMN "ipAddress" TYPE INET USING "ipAddress"::INET;

-- AlterTable
ALTER TABLE "refresh_tokens"
  ALTER COLUMN "ipAddress" TYPE INET USING "ipAddress"::INET;

-- AlterTable
ALTER TABLE "signup_tokens"
  ALTER COLUMN "ipAddress" TYPE INET USING "ipAddress"::INET;

-- (Optional but recommended for performance)
CREATE INDEX IF NOT EXISTS "LoginAttempt_ip_cidr_idx" ON "LoginAttempt" USING GIST ("ipAddress" inet_ops);
CREATE INDEX IF NOT EXISTS "audit_logs_ip_cidr_idx" ON "audit_logs" USING GIST ("ipAddress" inet_ops);
CREATE INDEX IF NOT EXISTS "refresh_tokens_ip_cidr_idx" ON "refresh_tokens" USING GIST ("ipAddress" inet_ops);
CREATE INDEX IF NOT EXISTS "signup_tokens_ip_cidr_idx" ON "signup_tokens" USING GIST ("ipAddress" inet_ops);
