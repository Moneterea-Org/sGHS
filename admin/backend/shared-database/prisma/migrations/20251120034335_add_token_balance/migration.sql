/*
  Warnings:

  - You are about to drop the column `lifetimeWithdrawals` on the `fiat_balances` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "TokenLedgerType" AS ENUM ('MINT', 'BURN');

-- CreateEnum
CREATE TYPE "TokenLedgerStatus" AS ENUM ('PENDING', 'POSTED', 'FAILED');

-- AlterTable
ALTER TABLE "fiat_balances" DROP COLUMN "lifetimeWithdrawals",
ADD COLUMN     "lifetimeRedemptions" DECIMAL(18,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "token_balances" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platformMinted" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "platformBurned" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "netPlatformBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "actualBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncedBalance" DECIMAL(30,2),
    "balanceDiscrepancy" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "balanceVersion" INTEGER NOT NULL DEFAULT 0,
    "lastTransactionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "token_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "token_ledger_entries" (
    "id" TEXT NOT NULL,
    "tokenBalanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TokenLedgerType" NOT NULL,
    "amount" DECIMAL(30,2) NOT NULL,
    "direction" TEXT NOT NULL,
    "balanceBefore" DECIMAL(30,2) NOT NULL,
    "balanceAfter" DECIMAL(30,2) NOT NULL,
    "referenceType" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "txHash" TEXT,
    "blockNumber" INTEGER,
    "description" TEXT NOT NULL,
    "metadata" JSONB,
    "status" "TokenLedgerStatus" NOT NULL DEFAULT 'POSTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "token_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "token_balances_userId_key" ON "token_balances"("userId");

-- CreateIndex
CREATE INDEX "token_balances_userId_idx" ON "token_balances"("userId");

-- CreateIndex
CREATE INDEX "token_ledger_entries_tokenBalanceId_idx" ON "token_ledger_entries"("tokenBalanceId");

-- CreateIndex
CREATE INDEX "token_ledger_entries_userId_idx" ON "token_ledger_entries"("userId");

-- CreateIndex
CREATE INDEX "token_ledger_entries_type_idx" ON "token_ledger_entries"("type");

-- CreateIndex
CREATE INDEX "token_ledger_entries_createdAt_idx" ON "token_ledger_entries"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "token_balances" ADD CONSTRAINT "token_balances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_ledger_entries" ADD CONSTRAINT "token_ledger_entries_tokenBalanceId_fkey" FOREIGN KEY ("tokenBalanceId") REFERENCES "token_balances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
