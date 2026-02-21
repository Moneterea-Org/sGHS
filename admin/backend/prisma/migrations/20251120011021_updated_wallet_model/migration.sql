/*
  Warnings:

  - You are about to drop the column `lastBalanceSync` on the `wallets` table. All the data in the column will be lost.
  - You are about to drop the column `lastBalanceUpdate` on the `wallets` table. All the data in the column will be lost.
  - You are about to drop the column `totalBalance` on the `wallets` table. All the data in the column will be lost.
  - You are about to drop the `wallet_chain_balances` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "wallet_chain_balances" DROP CONSTRAINT "wallet_chain_balances_walletId_fkey";

-- AlterTable
ALTER TABLE "wallets" DROP COLUMN "lastBalanceSync",
DROP COLUMN "lastBalanceUpdate",
DROP COLUMN "totalBalance";

-- DropTable
DROP TABLE "wallet_chain_balances";
