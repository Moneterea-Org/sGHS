/*
  Warnings:

  - The values [CONFIRMED] on the enum `TransactionStatus` will be removed. If these variants are still used in the database, this will fail.
  - The values [PENDING,PENDING_APPROVAL] on the enum `redeem_status` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `fiatAccountId` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the `fiat_balances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `fiat_ledger_entries` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `token_balances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `token_balances_per_chain` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `token_ledger_entries` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[address]` on the table `burn_wallets` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[depositId]` on the table `transactions` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[address]` on the table `wallets` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,address]` on the table `wallets` will be added. If there are existing duplicate values, this will fail.
  - Made the column `depositId` on table `transactions` required. This step will fail if there are existing NULL values in that column.

*/
-- Data migration: map CONFIRMED -> COMPLETED so enum change succeeds
UPDATE "deposit_transactions" SET "status" = 'COMPLETED' WHERE "status" = 'CONFIRMED';
UPDATE "transactions" SET "status" = 'COMPLETED' WHERE "status" = 'CONFIRMED';

-- AlterEnum
BEGIN;
CREATE TYPE "TransactionStatus_new" AS ENUM ('INITIATED', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'AWAITING_PAYMENT');
ALTER TABLE "public"."deposit_transactions" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "public"."transactions" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "transactions" ALTER COLUMN "status" TYPE "TransactionStatus_new" USING ("status"::text::"TransactionStatus_new");
ALTER TABLE "deposit_transactions" ALTER COLUMN "status" TYPE "TransactionStatus_new" USING ("status"::text::"TransactionStatus_new");
ALTER TYPE "TransactionStatus" RENAME TO "TransactionStatus_old";
ALTER TYPE "TransactionStatus_new" RENAME TO "TransactionStatus";
DROP TYPE "public"."TransactionStatus_old";
ALTER TABLE "deposit_transactions" ALTER COLUMN "status" SET DEFAULT 'PENDING';
ALTER TABLE "transactions" ALTER COLUMN "status" SET DEFAULT 'INITIATED';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "redeem_status_new" AS ENUM ('AWAITING_SGHS', 'SGHS_RECEIVED', 'APPROVED', 'REJECTED', 'BURNING', 'BURNED', 'PAYOUT_INITIATED', 'COMPLETED', 'FAILED', 'CANCELLED');
ALTER TABLE "public"."redeem_transactions" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "redeem_transactions" ALTER COLUMN "status" TYPE "redeem_status_new" USING ("status"::text::"redeem_status_new");
ALTER TYPE "redeem_status" RENAME TO "redeem_status_old";
ALTER TYPE "redeem_status_new" RENAME TO "redeem_status";
DROP TYPE "public"."redeem_status_old";
ALTER TABLE "redeem_transactions" ALTER COLUMN "status" SET DEFAULT 'AWAITING_SGHS';
COMMIT;

-- DropForeignKey
ALTER TABLE "SecurityPolicy" DROP CONSTRAINT "SecurityPolicy_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "blockchain_settings" DROP CONSTRAINT "blockchain_settings_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "chain_configurations" DROP CONSTRAINT "chain_configurations_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "cleanup_settings" DROP CONSTRAINT "cleanup_settings_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "fiat_balances" DROP CONSTRAINT "fiat_balances_businessProfileId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_balances" DROP CONSTRAINT "fiat_balances_userId_fkey";

-- DropForeignKey
ALTER TABLE "fiat_ledger_entries" DROP CONSTRAINT "fiat_ledger_entries_fiatBalanceId_fkey";

-- DropForeignKey
ALTER TABLE "smart_contracts" DROP CONSTRAINT "smart_contracts_createdBy_fkey";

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

-- DropIndex
DROP INDEX "burn_wallets_chain_id_address_key";

-- AlterTable
ALTER TABLE "redeem_transactions" ALTER COLUMN "status" SET DEFAULT 'AWAITING_SGHS';

-- AlterTable
ALTER TABLE "transaction_limits" ADD COLUMN     "dailyMintedPerChain" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "dailyRedeemedPerChain" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "lastChainDailyReset" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "fiatAccountId",
ALTER COLUMN "status" SET DEFAULT 'INITIATED',
ALTER COLUMN "depositId" SET NOT NULL;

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

-- CreateIndex (IF NOT EXISTS: may already exist from earlier migrations when replaying in shadow DB)
CREATE UNIQUE INDEX IF NOT EXISTS "burn_wallets_address_key" ON "burn_wallets"("address");

-- CreateIndex (transactions_depositId_key already added in 20260219230000_add_transactions_deposit_id)
CREATE UNIQUE INDEX IF NOT EXISTS "transactions_depositId_key" ON "transactions"("depositId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "wallets_address_key" ON "wallets"("address");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "wallets_userId_address_key" ON "wallets"("userId", "address");

-- AddForeignKey
ALTER TABLE "SecurityPolicy" ADD CONSTRAINT "SecurityPolicy_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blockchain_settings" ADD CONSTRAINT "blockchain_settings_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smart_contracts" ADD CONSTRAINT "smart_contracts_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chain_configurations" ADD CONSTRAINT "chain_configurations_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cleanup_settings" ADD CONSTRAINT "cleanup_settings_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
