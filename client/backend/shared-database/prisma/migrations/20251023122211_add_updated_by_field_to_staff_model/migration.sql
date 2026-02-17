-- AlterTable
ALTER TABLE "staff" ADD COLUMN     "updatedBy" TEXT,
ALTER COLUMN "updatedAt" DROP NOT NULL;
