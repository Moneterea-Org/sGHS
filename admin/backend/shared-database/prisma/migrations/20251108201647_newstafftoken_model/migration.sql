-- CreateTable
CREATE TABLE "new_staff_signup" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "usedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "new_staff_signup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "new_staff_signup_token_key" ON "new_staff_signup"("token");

-- CreateIndex
CREATE INDEX "new_staff_signup_email_idx" ON "new_staff_signup"("email");

-- CreateIndex
CREATE INDEX "new_staff_signup_token_idx" ON "new_staff_signup"("token");

-- CreateIndex
CREATE INDEX "new_staff_signup_expiresAt_idx" ON "new_staff_signup"("expiresAt");
