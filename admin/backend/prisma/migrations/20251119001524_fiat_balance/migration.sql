/*
  Warnings:

  - You are about to drop the column `blockNumber` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `chainId` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `cryptoAmount` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `mintedAt` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `paidAt` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `processingFee` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `totalAmount` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `txHash` on the `deposit_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `walletId` on the `deposit_transactions` table. All the data in the column will be lost.
  - The `status` column on the `deposit_transactions` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `balance` on the `fiat_accounts` table. All the data in the column will be lost.
  - You are about to drop the column `isFrozen` on the `fiat_accounts` table. All the data in the column will be lost.
  - You are about to drop the column `verificationMethod` on the `fiat_accounts` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `wallet_chain_balances` table. All the data in the column will be lost.
  - You are about to drop the column `nativeBalance` on the `wallet_chain_balances` table. All the data in the column will be lost.
  - You are about to drop the column `tokenBalance` on the `wallet_chain_balances` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedMnemonic` on the `wallets` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedPrivateKey` on the `wallets` table. All the data in the column will be lost.
  - You are about to drop the `fiat_account_transactions` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[verificationToken]` on the table `wallets` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,address]` on the table `wallets` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "FiatLedgerType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'MINT_SGHS', 'BURN_SGHS', 'FEE', 'REFUND', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'REVERSAL', 'INTEREST_EARNED', 'CHARGEBACK', 'BONUS', 'PENALTY');

-- CreateEnum
CREATE TYPE "FiatLedgerStatus" AS ENUM ('PENDING', 'POSTED', 'REVERSED', 'FAILED');

-- DropForeignKey
ALTER TABLE "fiat_account_transactions" DROP CONSTRAINT "fiat_account_transactions_businessProfileId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_account_transactions" DROP CONSTRAINT "fiat_account_transactions_fiatAccountId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_account_transactions" DROP CONSTRAINT "fiat_account_transactions_userId_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_walletId_fkey";

-- DropIndex
DROP INDEX "deposit_transactions_txHash_key";

-- DropIndex
DROP INDEX "wallets_userId_key";

-- AlterTable
ALTER TABLE "deposit_transactions" DROP COLUMN "blockNumber",
DROP COLUMN "chainId",
DROP COLUMN "cryptoAmount",
DROP COLUMN "mintedAt",
DROP COLUMN "paidAt",
DROP COLUMN "processingFee",
DROP COLUMN "totalAmount",
DROP COLUMN "txHash",
DROP COLUMN "walletId",
DROP COLUMN "status",
ADD COLUMN     "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "fiat_accounts" DROP COLUMN "balance",
DROP COLUMN "isFrozen",
DROP COLUMN "verificationMethod";

-- AlterTable
ALTER TABLE "wallet_chain_balances" DROP COLUMN "isActive",
DROP COLUMN "nativeBalance",
DROP COLUMN "tokenBalance",
ADD COLUMN     "balance" DECIMAL(30,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "wallets" DROP COLUMN "encryptedMnemonic",
DROP COLUMN "encryptedPrivateKey",
ADD COLUMN     "frozenAt" TIMESTAMP(3),
ADD COLUMN     "frozenReason" TEXT,
ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastBalanceUpdate" TIMESTAMP(3),
ADD COLUMN     "lastUsedAt" TIMESTAMP(3),
ADD COLUMN     "lastUsedIpAddress" TEXT,
ADD COLUMN     "lastUsedLocation" TEXT,
ADD COLUMN     "preferredChainId" TEXT NOT NULL DEFAULT '8453',
ADD COLUMN     "verificationAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "verificationMethod" TEXT,
ADD COLUMN     "verificationToken" TEXT,
ADD COLUMN     "verificationTokenExpiry" TIMESTAMP(3),
ADD COLUMN     "verifiedAt" TIMESTAMP(3);

-- DropTable
DROP TABLE "fiat_account_transactions";

-- DropEnum
DROP TYPE "DepositStatus";

-- CreateTable
CREATE TABLE "fiat_balances" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "businessProfileId" TEXT,
    "availableBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "pendingBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "reservedBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "totalBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "lifetimeDeposits" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "lifetimeWithdrawals" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "lifetimeConverted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "lifetimeFees" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "lastTransactionId" TEXT,
    "lastTransactionAt" TIMESTAMP(3),
    "balanceVersion" INTEGER NOT NULL DEFAULT 0,
    "lastReconciliation" TIMESTAMP(3),
    "computedBalance" DECIMAL(18,2),
    "balanceDiscrepancy" DECIMAL(18,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fiat_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fiat_ledger_entries" (
    "id" TEXT NOT NULL,
    "fiatBalanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessProfileId" TEXT,
    "type" "FiatLedgerType" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "direction" TEXT NOT NULL,
    "balanceBefore" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(18,2) NOT NULL,
    "referenceType" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "metadata" JSONB,
    "status" "FiatLedgerStatus" NOT NULL DEFAULT 'POSTED',
    "reversedAt" TIMESTAMP(3),
    "reversedBy" TEXT,
    "reversalEntryId" TEXT,
    "reversalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "fiat_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fiat_balances_userId_key" ON "fiat_balances"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "fiat_balances_businessProfileId_key" ON "fiat_balances"("businessProfileId");

-- CreateIndex
CREATE INDEX "fiat_balances_userId_idx" ON "fiat_balances"("userId");

-- CreateIndex
CREATE INDEX "fiat_balances_businessProfileId_idx" ON "fiat_balances"("businessProfileId");

-- CreateIndex
CREATE INDEX "fiat_balances_availableBalance_idx" ON "fiat_balances"("availableBalance");

-- CreateIndex
CREATE INDEX "fiat_balances_lastTransactionAt_idx" ON "fiat_balances"("lastTransactionAt");

-- CreateIndex
CREATE UNIQUE INDEX "fiat_ledger_entries_reversalEntryId_key" ON "fiat_ledger_entries"("reversalEntryId");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_fiatBalanceId_idx" ON "fiat_ledger_entries"("fiatBalanceId");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_userId_idx" ON "fiat_ledger_entries"("userId");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_businessProfileId_idx" ON "fiat_ledger_entries"("businessProfileId");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_type_idx" ON "fiat_ledger_entries"("type");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_status_idx" ON "fiat_ledger_entries"("status");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_referenceType_referenceId_idx" ON "fiat_ledger_entries"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_createdAt_idx" ON "fiat_ledger_entries"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "fiat_ledger_entries_direction_idx" ON "fiat_ledger_entries"("direction");

-- CreateIndex
CREATE INDEX "deposit_transactions_status_idx" ON "deposit_transactions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_verificationToken_key" ON "wallets"("verificationToken");

-- CreateIndex
CREATE INDEX "wallets_isVerified_idx" ON "wallets"("isVerified");

-- CreateIndex
CREATE INDEX "wallets_isActive_idx" ON "wallets"("isActive");

-- CreateIndex
CREATE INDEX "wallets_isDefault_idx" ON "wallets"("isDefault");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_address_key" ON "wallets"("userId", "address");

-- AddForeignKey
ALTER TABLE "fiat_balances" ADD CONSTRAINT "fiat_balances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_balances" ADD CONSTRAINT "fiat_balances_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiat_ledger_entries" ADD CONSTRAINT "fiat_ledger_entries_fiatBalanceId_fkey" FOREIGN KEY ("fiatBalanceId") REFERENCES "fiat_balances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
