/*
  Warnings:

  - A unique constraint covering the columns `[verificationToken]` on the table `fiat_accounts` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "fiat_accounts" ADD COLUMN     "verificationAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "verificationToken" TEXT,
ADD COLUMN     "verificationTokenExpiry" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "fiat_accounts_verificationToken_key" ON "fiat_accounts"("verificationToken");
