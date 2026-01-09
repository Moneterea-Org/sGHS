-- AlterTable
ALTER TABLE "permission" ADD COLUMN     "createdBy" TEXT;

-- AddForeignKey
ALTER TABLE "permission" ADD CONSTRAINT "permission_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
