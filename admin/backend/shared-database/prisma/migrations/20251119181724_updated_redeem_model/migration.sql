/*
  Warnings:

  - You are about to drop the `withdrawal_transactions` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "redeem_status" AS ENUM ('PENDING', 'AWAITING_SGHS', 'SGHS_RECEIVED', 'PENDING_APPROVAL', 'APPROVED', 'BURNING', 'BURNED', 'PAYOUT_INITIATED', 'COMPLETED', 'FAILED', 'REJECTED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "withdrawal_transactions" DROP CONSTRAINT "withdrawal_transactions_fiatAccountId_fkey";

-- DropForeignKey
ALTER TABLE "withdrawal_transactions" DROP CONSTRAINT "withdrawal_transactions_userId_fkey";

-- DropTable
DROP TABLE "withdrawal_transactions";

-- CreateTable
CREATE TABLE "redeem_transactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "fiatAccountId" TEXT NOT NULL,
    "cryptoAmount" DECIMAL(30,2) NOT NULL,
    "fiatAmount" DECIMAL(18,2) NOT NULL,
    "fiatCurrency" TEXT NOT NULL DEFAULT 'GHS',
    "exchangeRate" DECIMAL(18,8) NOT NULL,
    "processingFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "gasFee" DECIMAL(18,8),
    "totalFee" DECIMAL(18,2) NOT NULL,
    "redeemMethod" "PaymentMethod" NOT NULL,
    "userTxHash" TEXT,
    "userTxBlockNumber" INTEGER,
    "userTxConfirmedAt" TIMESTAMP(3),
    "burnTxHash" TEXT,
    "burnBlockNumber" INTEGER,
    "burnBlockHash" TEXT,
    "chainId" TEXT NOT NULL,
    "status" "redeem_status" NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "payoutReference" TEXT,
    "payoutProvider" TEXT,
    "payoutDate" TIMESTAMP(3),
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "description" TEXT,
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivedAt" TIMESTAMP(3),
    "burnedAt" TIMESTAMP(3),
    "payoutInitiatedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "redeem_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "redeem_transactions_userTxHash_key" ON "redeem_transactions"("userTxHash");

-- CreateIndex
CREATE UNIQUE INDEX "redeem_transactions_burnTxHash_key" ON "redeem_transactions"("burnTxHash");

-- CreateIndex
CREATE UNIQUE INDEX "redeem_transactions_payoutReference_key" ON "redeem_transactions"("payoutReference");

-- CreateIndex
CREATE INDEX "redeem_transactions_userId_idx" ON "redeem_transactions"("userId");

-- CreateIndex
CREATE INDEX "redeem_transactions_status_idx" ON "redeem_transactions"("status");

-- CreateIndex
CREATE INDEX "redeem_transactions_createdAt_idx" ON "redeem_transactions"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "redeem_transactions_userTxHash_idx" ON "redeem_transactions"("userTxHash");

-- AddForeignKey
ALTER TABLE "redeem_transactions" ADD CONSTRAINT "redeem_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "redeem_transactions" ADD CONSTRAINT "redeem_transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "redeem_transactions" ADD CONSTRAINT "redeem_transactions_fiatAccountId_fkey" FOREIGN KEY ("fiatAccountId") REFERENCES "fiat_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
