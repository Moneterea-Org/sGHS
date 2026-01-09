/*
  Warnings:

  - You are about to drop the column `mintLastReset` on the `transaction_limits` table. All the data in the column will be lost.
  - You are about to drop the column `redeemedLastReset` on the `transaction_limits` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "transaction_limits" DROP COLUMN "mintLastReset",
DROP COLUMN "redeemedLastReset",
ADD COLUMN     "dailyTransactionCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastDailyReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "lastMonthlyReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "lastYearlyReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "monthlyTransactionCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "yearlyMinted" DECIMAL(20,2) DEFAULT 0,
ADD COLUMN     "yearlyRedeemed" DECIMAL(20,2) DEFAULT 0,
ALTER COLUMN "dailyMinted" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "monthlyMinted" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "dailyRedeemed" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "monthlyRedeemed" SET DATA TYPE DECIMAL(20,2);

-- CreateIndex
CREATE INDEX "transaction_limits_userId_idx" ON "transaction_limits"("userId");

-- CreateIndex
CREATE INDEX "transaction_limits_lastDailyReset_idx" ON "transaction_limits"("lastDailyReset");

-- CreateIndex
CREATE INDEX "transaction_limits_lastMonthlyReset_idx" ON "transaction_limits"("lastMonthlyReset");
