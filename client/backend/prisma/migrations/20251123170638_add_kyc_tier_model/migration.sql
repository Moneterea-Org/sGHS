/*
  Warnings:

  - You are about to drop the column `monthlyRdemption` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - Added the required column `monthlyRedemption` to the `kyc_tier_limits` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "kyc_tier_limits" DROP COLUMN "monthlyRdemption",
ADD COLUMN     "monthlyRedemption" DECIMAL(20,2) NOT NULL;
