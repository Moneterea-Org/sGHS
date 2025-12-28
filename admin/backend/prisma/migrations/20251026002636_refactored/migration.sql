/*
  Warnings:

  - You are about to drop the column `createdBy` on the `permission` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `permission` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `role` table. All the data in the column will be lost.
  - The `type` column on the `role` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `salary` column on the `staff` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "RoleType" AS ENUM ('System', 'Custom');

-- DropForeignKey
ALTER TABLE "public"."permission" DROP CONSTRAINT "permission_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "public"."permission" DROP CONSTRAINT "permission_updatedBy_fkey";

-- AlterTable
ALTER TABLE "permission" DROP COLUMN "createdBy",
DROP COLUMN "updatedBy";

-- AlterTable
ALTER TABLE "role" DROP COLUMN "status",
DROP COLUMN "type",
ADD COLUMN     "type" "RoleType" NOT NULL DEFAULT 'Custom';

-- AlterTable
ALTER TABLE "staff" DROP COLUMN "salary",
ADD COLUMN     "salary" DECIMAL(10,2);

-- CreateIndex
CREATE INDEX "role_on_permission_role_id_idx" ON "role_on_permission"("role_id");

-- CreateIndex
CREATE INDEX "role_on_permission_permission_id_idx" ON "role_on_permission"("permission_id");
