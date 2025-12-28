/*
  Warnings:

  - You are about to alter the column `ipAddress` on the `LoginAttempt` table. The data in that column could be lost. The data in that column will be cast from `Inet` to `Unsupported("INET")`.
  - You are about to alter the column `ipAddress` on the `audit_logs` table. The data in that column could be lost. The data in that column will be cast from `Inet` to `Unsupported("INET")`.
  - You are about to alter the column `ipAddress` on the `refresh_tokens` table. The data in that column could be lost. The data in that column will be cast from `Inet` to `Unsupported("INET")`.
  - You are about to alter the column `ipAddress` on the `signup_tokens` table. The data in that column could be lost. The data in that column will be cast from `Inet` to `Unsupported("INET")`.

*/
-- DropIndex
DROP INDEX "public"."LoginAttempt_ip_cidr_idx";

-- DropIndex
DROP INDEX "public"."audit_logs_ip_cidr_idx";

-- DropIndex
DROP INDEX "public"."refresh_tokens_ip_cidr_idx";

-- DropIndex
DROP INDEX "public"."signup_tokens_ip_cidr_idx";

-- AlterTable
ALTER TABLE "LoginAttempt" ALTER COLUMN "ipAddress" SET DATA TYPE INET;

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "ipAddress" SET DATA TYPE INET;

-- AlterTable
ALTER TABLE "refresh_tokens" ALTER COLUMN "ipAddress" SET DATA TYPE INET;

-- AlterTable
ALTER TABLE "signup_tokens" ALTER COLUMN "ipAddress" SET DATA TYPE INET;

-- AlterTable
ALTER TABLE "staff" ALTER COLUMN "allowedIPs" SET DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "passwordHistory" SET DEFAULT ARRAY[]::TEXT[];

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

ALTER TABLE "LoginAttempt"
  ALTER COLUMN "id" SET DEFAULT gen_random_uuid();
