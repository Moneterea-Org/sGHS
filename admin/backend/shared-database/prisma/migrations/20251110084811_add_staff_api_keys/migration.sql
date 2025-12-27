-- CreateTable
CREATE TABLE "api_keys" (
    "id" TEXT NOT NULL,
    "publicKey" TEXT NOT NULL,
    "secretKey" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "service" TEXT NOT NULL DEFAULT 'admin-client-api',
    "description" TEXT,
    "permissions" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "allowedIps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_keys_publicKey_key" ON "api_keys"("publicKey");

-- CreateIndex
CREATE UNIQUE INDEX "api_keys_secretKey_key" ON "api_keys"("secretKey");

-- CreateIndex
CREATE INDEX "api_keys_staffId_idx" ON "api_keys"("staffId");

-- CreateIndex
CREATE INDEX "api_keys_publicKey_idx" ON "api_keys"("publicKey");

-- CreateIndex
CREATE INDEX "api_keys_secretKey_idx" ON "api_keys"("secretKey");

-- AddForeignKey
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
