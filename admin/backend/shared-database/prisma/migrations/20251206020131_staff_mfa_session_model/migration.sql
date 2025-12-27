-- CreateTable
CREATE TABLE "StaffMfaSession" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffMfaSession_id_key" ON "StaffMfaSession"("id");

-- CreateIndex
CREATE INDEX "StaffMfaSession_staffId_idx" ON "StaffMfaSession"("staffId");

-- AddForeignKey
ALTER TABLE "StaffMfaSession" ADD CONSTRAINT "StaffMfaSession_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
