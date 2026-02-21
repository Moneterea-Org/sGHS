/*
  Warnings:

  - A unique constraint covering the columns `[depositId]` on the table `transactions` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
DROP INDEX IF EXISTS "transactions_depositId_key";
CREATE UNIQUE INDEX "transactions_depositId_key" ON "transactions"("depositId");
