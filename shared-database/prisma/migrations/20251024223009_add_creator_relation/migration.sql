-- AlterTable
ALTER TABLE "role" ADD COLUMN     "updatedBy" TEXT;

-- AddForeignKey
ALTER TABLE "role" ADD CONSTRAINT "role_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
