/*
  Warnings:

  - The values [WITHDRAWAL] on the enum `FiatLedgerType` will be removed. If these variants are still used in the database, this will fail.
  - The values [WITHDRAWAL] on the enum `TransactionType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `dailyWithdrawalLimit` on the `transaction_limits` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyWithdrawalLimit` on the `transaction_limits` table. All the data in the column will be lost.
  - You are about to drop the column `singleWithdrawalLimit` on the `transaction_limits` table. All the data in the column will be lost.
  - Added the required column `dailyRedemptionLimit` to the `transaction_limits` table without a default value. This is not possible if the table is not empty.
  - Added the required column `monthlyRedemptionLimit` to the `transaction_limits` table without a default value. This is not possible if the table is not empty.
  - Added the required column `singleRedemptionLimit` to the `transaction_limits` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "FiatLedgerType_new" AS ENUM ('DEPOSIT', 'REDEMPTION', 'MINT_SGHS', 'BURN_SGHS', 'FEE', 'REFUND', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'REVERSAL', 'INTEREST_EARNED', 'CHARGEBACK', 'BONUS', 'PENALTY');
ALTER TABLE "fiat_ledger_entries" ALTER COLUMN "type" TYPE "FiatLedgerType_new" USING ("type"::text::"FiatLedgerType_new");
ALTER TYPE "FiatLedgerType" RENAME TO "FiatLedgerType_old";
ALTER TYPE "FiatLedgerType_new" RENAME TO "FiatLedgerType";
DROP TYPE "public"."FiatLedgerType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "TransactionType_new" AS ENUM ('DEPOSIT', 'REDEMPTION', 'TRANSFER', 'MINT', 'BURN', 'FEE', 'REFUND', 'ADJUSTMENT');
ALTER TABLE "transactions" ALTER COLUMN "type" TYPE "TransactionType_new" USING ("type"::text::"TransactionType_new");
ALTER TYPE "TransactionType" RENAME TO "TransactionType_old";
ALTER TYPE "TransactionType_new" RENAME TO "TransactionType";
DROP TYPE "public"."TransactionType_old";
COMMIT;

-- AlterTable
ALTER TABLE "transaction_limits" DROP COLUMN "dailyWithdrawalLimit",
DROP COLUMN "monthlyWithdrawalLimit",
DROP COLUMN "singleWithdrawalLimit",
ADD COLUMN     "dailyRedemptionLimit" DECIMAL(18,2) NOT NULL,
ADD COLUMN     "monthlyRedemptionLimit" DECIMAL(18,2) NOT NULL,
ADD COLUMN     "singleRedemptionLimit" DECIMAL(18,2) NOT NULL;
