/*
  Warnings:

  - A unique constraint covering the columns `[value]` on the table `permission` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `value` to the `permission` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "permission" ADD COLUMN     "value" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "permission_value_key" ON "permission"("value");
