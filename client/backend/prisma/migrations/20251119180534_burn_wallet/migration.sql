/*
  Warnings:

  - You are about to drop the column `totalBalance` on the `fiat_balances` table. All the data in the column will be lost.
  - You are about to drop the `reserve_accounts` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "fiat_balances" DROP COLUMN "totalBalance";

-- DropTable
DROP TABLE "reserve_accounts";

-- CreateTable
CREATE TABLE "burn_wallets" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "chainName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "encryptedPrivateKey" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "purpose" TEXT NOT NULL,
    "totalReceived" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "totalBurned" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "burn_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "burn_wallets_address_key" ON "burn_wallets"("address");

-- CreateIndex
CREATE INDEX "burn_wallets_address_idx" ON "burn_wallets"("address");
