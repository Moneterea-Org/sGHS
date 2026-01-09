/*
  Warnings:

  - You are about to drop the column `dailyWithdrawal` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyWithdrawal` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - You are about to drop the column `singleWithdrawal` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - Added the required column `dailyRedemption` to the `kyc_tier_limits` table without a default value. This is not possible if the table is not empty.
  - Added the required column `monthlyRdemption` to the `kyc_tier_limits` table without a default value. This is not possible if the table is not empty.
  - Added the required column `singleRedemption` to the `kyc_tier_limits` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "kyc_tier_limits" DROP COLUMN "dailyWithdrawal",
DROP COLUMN "monthlyWithdrawal",
DROP COLUMN "singleWithdrawal",
ADD COLUMN     "dailyRedemption" DECIMAL(20,2) NOT NULL,
ADD COLUMN     "monthlyRdemption" DECIMAL(20,2) NOT NULL,
ADD COLUMN     "singleRedemption" DECIMAL(20,2) NOT NULL;
