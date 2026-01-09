/*
  Warnings:

  - You are about to drop the column `fromAddress` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the column `dailySpent` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `dailyTransactionLimit` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `limitsLastReset` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `monthlySpent` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyTransactionLimit` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `singleTransactionLimit` on the `users` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "LimitsType" AS ENUM ('DEFAULT', 'CUSTOM', 'ENHANCED', 'RESTRICTED');

-- CreateEnum
CREATE TYPE "RiskAdjustment" AS ENUM ('NONE', 'INCREASED', 'REDUCED', 'FROZEN');

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "fromAddress";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "dailySpent",
DROP COLUMN "dailyTransactionLimit",
DROP COLUMN "limitsLastReset",
DROP COLUMN "monthlySpent",
DROP COLUMN "monthlyTransactionLimit",
DROP COLUMN "singleTransactionLimit";

-- CreateTable
CREATE TABLE "transaction_limits" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "singleTransactionLimit" DECIMAL(18,2) NOT NULL,
    "dailyTransactionLimit" DECIMAL(18,2) NOT NULL,
    "monthlyTransactionLimit" DECIMAL(18,2) NOT NULL,
    "singleMintLimit" DECIMAL(18,2) NOT NULL,
    "dailyMintLimit" DECIMAL(18,2) NOT NULL,
    "monthlyMintLimit" DECIMAL(18,2) NOT NULL,
    "singleWithdrawalLimit" DECIMAL(18,2) NOT NULL,
    "dailyWithdrawalLimit" DECIMAL(18,2) NOT NULL,
    "monthlyWithdrawalLimit" DECIMAL(18,2) NOT NULL,
    "dailyTransactionSpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlyTransactionSpent" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "transactionLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dailyMinted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlyMinted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "mintLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dailyWithdrawn" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlyWithdrawn" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "withdrawalLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "limitsType" "LimitsType" NOT NULL DEFAULT 'DEFAULT',
    "basedOnKycTier" BOOLEAN NOT NULL DEFAULT true,
    "customReason" TEXT,
    "setBy" TEXT,
    "setAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "riskAdjustment" "RiskAdjustment" NOT NULL DEFAULT 'NONE',
    "adjustmentNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transaction_limits_userId_key" ON "transaction_limits"("userId");

-- AddForeignKey
ALTER TABLE "transaction_limits" ADD CONSTRAINT "transaction_limits_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
