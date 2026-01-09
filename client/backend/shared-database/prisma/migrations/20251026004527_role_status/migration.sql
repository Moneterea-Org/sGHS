/*
  Warnings:

  - The `type` column on the `role` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `role` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "role_type" AS ENUM ('System', 'Custom');

-- CreateEnum
CREATE TYPE "role_status" AS ENUM ('Active', 'Inactive', 'Pending');

-- AlterTable
ALTER TABLE "role" DROP COLUMN "type",
ADD COLUMN     "type" "role_type" NOT NULL DEFAULT 'Custom',
DROP COLUMN "status",
ADD COLUMN     "status" "role_status" NOT NULL DEFAULT 'Pending';

-- DropEnum
DROP TYPE "public"."RoleStatus";

-- DropEnum
DROP TYPE "public"."RoleType";
