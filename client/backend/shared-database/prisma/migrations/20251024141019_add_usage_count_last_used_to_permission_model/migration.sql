-- AlterTable
ALTER TABLE "permission" ADD COLUMN     "lastUsed" TIMESTAMP(3),
ADD COLUMN     "usageCount" INTEGER NOT NULL DEFAULT 0;
