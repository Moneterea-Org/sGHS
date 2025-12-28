/*
  Warnings:

  - You are about to drop the column `department` on the `audit_logs` table. All the data in the column will be lost.
  - You are about to drop the column `department` on the `staff` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."staff_department_idx";

-- AlterTable
ALTER TABLE "audit_logs" DROP COLUMN "department";

-- AlterTable
ALTER TABLE "staff" DROP COLUMN "department";

-- DropEnum
DROP TYPE "public"."staff_department";
