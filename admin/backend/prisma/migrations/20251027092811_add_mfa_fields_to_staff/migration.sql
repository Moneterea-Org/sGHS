/*
  Warnings:

  - You are about to drop the column `totpBackupCodeHashes` on the `staff` table. All the data in the column will be lost.
  - You are about to drop the column `totpSecretCiphertext` on the `staff` table. All the data in the column will be lost.
  - You are about to drop the column `totpSecretIv` on the `staff` table. All the data in the column will be lost.
  - The `totpSecretKeyVersion` column on the `staff` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[hardwareKeyId]` on the table `staff` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "public"."staff" DROP CONSTRAINT "staff_roleAssignedBy_fkey";

-- AlterTable
ALTER TABLE "staff" DROP COLUMN "totpBackupCodeHashes",
DROP COLUMN "totpSecretCiphertext",
DROP COLUMN "totpSecretIv",
ADD COLUMN     "totpBackupCodes" JSONB,
ADD COLUMN     "totpSecretEncrypted" TEXT,
ADD COLUMN     "totpSecretIV" TEXT,
DROP COLUMN "totpSecretKeyVersion",
ADD COLUMN     "totpSecretKeyVersion" INTEGER DEFAULT 1;

-- CreateIndex
CREATE UNIQUE INDEX "staff_hardwareKeyId_key" ON "staff"("hardwareKeyId");

-- CreateIndex
CREATE INDEX "staff_lastMfaVerifiedAt_idx" ON "staff"("lastMfaVerifiedAt");

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_roleAssignedBy_fkey" FOREIGN KEY ("roleAssignedBy") REFERENCES "staff"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
