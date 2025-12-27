-- AlterTable
ALTER TABLE "permission" ADD COLUMN     "updatedBy" TEXT;

-- AddForeignKey
ALTER TABLE "permission" ADD CONSTRAINT "permission_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
