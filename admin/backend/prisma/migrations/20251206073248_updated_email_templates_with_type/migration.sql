/*
  Warnings:

  - A unique constraint covering the columns `[templateType]` on the table `EmailTemplate` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "EmailTemplateType" AS ENUM ('SIGNUP', 'WELCOME', 'PASSWORD_RESET', 'ACCOUNT_LOCKED', 'PASSWORD_CHANGED', 'PASSWORD_RESET_CONFIRMATION', 'PASSWORD_EXPIRY_WARNING', 'SECURITY_ALERT_INFO', 'SECURITY_ALERT_WARNING', 'SECURITY_ALERT_CRITICAL', 'SUPER_ADMIN_LOGIN_NOTIFICATION', 'SUSPICIOUS_ACTIVITY_ALERT', 'MFA_SETUP_REMINDER');

-- AlterTable
ALTER TABLE "EmailTemplate" ADD COLUMN     "templateType" "EmailTemplateType";

-- CreateIndex
CREATE UNIQUE INDEX "EmailTemplate_templateType_key" ON "EmailTemplate"("templateType");
