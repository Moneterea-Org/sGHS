/*
  Warnings:

  - You are about to drop the `token_configurations` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "token_configurations" DROP CONSTRAINT "token_configurations_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "token_configurations" DROP CONSTRAINT "token_configurations_updatedBy_fkey";

-- DropTable
DROP TABLE "token_configurations";

-- DropEnum
DROP TYPE "TokenType";
