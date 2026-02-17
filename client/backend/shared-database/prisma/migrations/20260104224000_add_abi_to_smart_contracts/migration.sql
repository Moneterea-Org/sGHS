/*
  Warnings:

  - Added the required column `abi` to the `smart_contracts` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable: Add ABI column with default empty array, then update existing rows
ALTER TABLE "smart_contracts" ADD COLUMN "abi" JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Remove default for future inserts
ALTER TABLE "smart_contracts" ALTER COLUMN "abi" DROP DEFAULT;
