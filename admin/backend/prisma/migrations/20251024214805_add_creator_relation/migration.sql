-- AddForeignKey
ALTER TABLE "role" ADD CONSTRAINT "role_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
