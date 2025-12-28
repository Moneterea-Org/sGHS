/*
  Warnings:

  - You are about to drop the column `secretKey` on the `api_keys` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[secretKeyHash]` on the table `api_keys` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `secretKeyEncrypted` to the `api_keys` table without a default value. This is not possible if the table is not empty.
  - Added the required column `secretKeyHash` to the `api_keys` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."api_keys_secretKey_idx";

-- DropIndex
DROP INDEX "public"."api_keys_secretKey_key";

-- AlterTable
ALTER TABLE "api_keys" DROP COLUMN "secretKey",
ADD COLUMN     "secretKeyEncrypted" TEXT NOT NULL,
ADD COLUMN     "secretKeyHash" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "api_keys_secretKeyHash_key" ON "api_keys"("secretKeyHash");
