/*
  Warnings:

  - The `status` column on the `permission` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `type` column on the `permission` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "permission_status" AS ENUM ('Active', 'Inactive', 'Deprecated');

-- AlterTable
ALTER TABLE "permission" DROP COLUMN "status",
ADD COLUMN     "status" "permission_status" NOT NULL DEFAULT 'Active',
DROP COLUMN "type",
ADD COLUMN     "type" "role_type" NOT NULL DEFAULT 'Custom';
