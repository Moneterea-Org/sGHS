/*
  Warnings:

  - You are about to drop the column `encryptedPrivateKey` on the `burn_wallets` table. All the data in the column will be lost.
  - You are about to drop the column `keyVersion` on the `burn_wallets` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "burn_wallets" DROP COLUMN "encryptedPrivateKey",
DROP COLUMN "keyVersion";
