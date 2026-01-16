/*
  Warnings:

  - You are about to drop the column `shareholderRegisterUrl` on the `business_kyc_records` table. All the data in the column will be lost.
  - You are about to drop the column `shareholdersData` on the `business_kyc_records` table. All the data in the column will be lost.
  - You are about to drop the column `shareholders` on the `business_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `dailyTransaction` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyTransaction` on the `kyc_tier_limits` table. All the data in the column will be lost.
  - You are about to drop the column `singleTransaction` on the `kyc_tier_limits` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "business_kyc_records" DROP COLUMN "shareholderRegisterUrl",
DROP COLUMN "shareholdersData";

-- AlterTable
ALTER TABLE "business_profiles" DROP COLUMN "shareholders";

-- AlterTable
ALTER TABLE "kyc_tier_limits" DROP COLUMN "dailyTransaction",
DROP COLUMN "monthlyTransaction",
DROP COLUMN "singleTransaction";
