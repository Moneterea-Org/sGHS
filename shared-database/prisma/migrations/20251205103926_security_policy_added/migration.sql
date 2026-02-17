-- CreateTable
CREATE TABLE "SecurityPolicy" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "mfaRequired" BOOLEAN NOT NULL DEFAULT false,
    "requireHardwareKey" BOOLEAN NOT NULL DEFAULT false,
    "ipWhitelistEnabled" BOOLEAN NOT NULL DEFAULT false,
    "allowedIPs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "geoRestrictionEnabled" BOOLEAN NOT NULL DEFAULT false,
    "allowedCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "blockVPNs" BOOLEAN NOT NULL DEFAULT false,
    "maxSessionDuration" INTEGER NOT NULL DEFAULT 1800000,
    "idleTimeout" INTEGER NOT NULL DEFAULT 600000,
    "maxConcurrentSessions" INTEGER NOT NULL DEFAULT 2,
    "requireReauthForCritical" BOOLEAN NOT NULL DEFAULT true,
    "reauthValidityWindow" INTEGER NOT NULL DEFAULT 300000,
    "trustedProxies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "vpnCheckEnabled" BOOLEAN NOT NULL DEFAULT false,
    "businessHoursOnly" BOOLEAN NOT NULL DEFAULT false,
    "allowedHoursStart" INTEGER DEFAULT 8,
    "allowedHoursEnd" INTEGER DEFAULT 18,
    "allowedDays" INTEGER[] DEFAULT ARRAY[1, 2, 3, 4, 5]::INTEGER[],
    "timezone" TEXT DEFAULT 'Africa/Accra',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "SecurityPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SecurityPolicy_type_key" ON "SecurityPolicy"("type");

-- CreateIndex
CREATE INDEX "SecurityPolicy_type_idx" ON "SecurityPolicy"("type");

-- AddForeignKey
ALTER TABLE "SecurityPolicy" ADD CONSTRAINT "SecurityPolicy_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
