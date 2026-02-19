-- CreateEnum
CREATE TYPE "ReconciliationCheckType" AS ENUM ('SUPPLY', 'INDEXER_LAG');

-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('MATCH', 'MISMATCH', 'HEALED', 'FAILED');

-- AlterEnum
ALTER TYPE "TransactionStatus" ADD VALUE 'INITIATED';

-- DropForeignKey
ALTER TABLE "fiat_balances" DROP CONSTRAINT "fiat_balances_businessProfileId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_balances" DROP CONSTRAINT "fiat_balances_userId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_ledger_entries" DROP CONSTRAINT "fiat_ledger_entries_fiatBalanceId_fkey";

-- DropForeignKey
ALTER TABLE "token_balances" DROP CONSTRAINT "token_balances_userId_fkey";

-- DropForeignKey
ALTER TABLE "token_balances_per_chain" DROP CONSTRAINT "token_balances_per_chain_tokenBalanceId_fkey";

-- DropForeignKey
ALTER TABLE "token_balances_per_chain" DROP CONSTRAINT "token_balances_per_chain_userId_fkey";

-- DropForeignKey
ALTER TABLE "token_ledger_entries" DROP CONSTRAINT "token_ledger_entries_tokenBalanceId_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_fiatAccountId_fkey";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "fiatAccountId",
ADD COLUMN     "depositId" TEXT NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'INITIATED';

-- DropTable
DROP TABLE "fiat_balances";

-- DropTable
DROP TABLE "fiat_ledger_entries";

-- DropTable
DROP TABLE "token_balances";

-- DropTable
DROP TABLE "token_balances_per_chain";

-- DropTable
DROP TABLE "token_ledger_entries";

-- CreateTable
CREATE TABLE "reconciliation_runs" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "checkType" "ReconciliationCheckType" NOT NULL,
    "onchainValue" TEXT,
    "offchainValue" TEXT,
    "delta" TEXT,
    "status" "ReconciliationStatus" NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reconciliation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reconciliation_runs_chainId_idx" ON "reconciliation_runs"("chainId");

-- CreateIndex
CREATE INDEX "reconciliation_runs_checkType_idx" ON "reconciliation_runs"("checkType");

-- CreateIndex
CREATE INDEX "reconciliation_runs_status_idx" ON "reconciliation_runs"("status");

-- CreateIndex
CREATE INDEX "reconciliation_runs_detectedAt_idx" ON "reconciliation_runs"("detectedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "burn_wallets_address_key" ON "burn_wallets"("address");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_depositId_key" ON "transactions"("depositId");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_address_key" ON "wallets"("address");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_address_key" ON "wallets"("userId", "address");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_depositId_fkey" FOREIGN KEY ("depositId") REFERENCES "deposit_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
