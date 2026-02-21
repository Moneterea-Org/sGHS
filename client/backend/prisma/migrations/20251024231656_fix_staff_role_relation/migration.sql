-- AlterTable
ALTER TABLE "staff" ADD COLUMN     "roleAssignedAt" TIMESTAMP(3),
ADD COLUMN     "roleAssignedBy" TEXT;

-- CreateIndex
CREATE INDEX "staff_roleId_idx" ON "staff"("roleId");

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_roleAssignedBy_fkey" FOREIGN KEY ("roleAssignedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
