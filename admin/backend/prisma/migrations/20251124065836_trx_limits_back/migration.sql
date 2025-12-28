-- CreateTable
CREATE TABLE "transaction_limits" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyMinted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlyMinted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "mintLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dailyRedeemed" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "monthlyRedeemed" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "redeemedLastReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transaction_limits_userId_key" ON "transaction_limits"("userId");

-- AddForeignKey
ALTER TABLE "transaction_limits" ADD CONSTRAINT "transaction_limits_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
