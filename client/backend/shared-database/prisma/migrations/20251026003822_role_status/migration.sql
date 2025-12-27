-- CreateEnum
CREATE TYPE "RoleStatus" AS ENUM ('Active', 'Pending', 'Inactive');

-- AlterTable
ALTER TABLE "role" ADD COLUMN     "status" "RoleStatus" NOT NULL DEFAULT 'Pending';
