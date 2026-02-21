/*
  Warnings:

  - You are about to drop the column `totpBackupCodes` on the `staff` table. All the data in the column will be lost.
  - You are about to drop the column `totpSecret` on the `staff` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "staff" DROP COLUMN "totpBackupCodes",
DROP COLUMN "totpSecret",
ADD COLUMN     "totpBackupCodeHashes" TEXT[],
ADD COLUMN     "totpSecretCiphertext" BYTEA,
ADD COLUMN     "totpSecretIv" BYTEA,
ADD COLUMN     "totpSecretKeyVersion" TEXT;
