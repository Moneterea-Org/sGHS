-- CreateEnum
CREATE TYPE "AddressStatus" AS ENUM ('PENDING', 'RECEIVED', 'SWEPT', 'FAILED', 'EXPIRED');

-- CreateTable
CREATE TABLE "redemption_addresses" (
    "id" TEXT NOT NULL,
    "redemptionId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "derivationPath" TEXT NOT NULL,
    "expectedAmount" DECIMAL(30,2) NOT NULL,
    "receivedAmount" DECIMAL(30,2),
    "status" "AddressStatus" NOT NULL DEFAULT 'PENDING',
    "txHash" TEXT,
    "blockNumber" INTEGER,
    "receivedAt" TIMESTAMP(3),
    "sweptAt" TIMESTAMP(3),
    "sweepTxHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "redemption_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "redemption_addresses_redemptionId_key" ON "redemption_addresses"("redemptionId");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_addresses_address_key" ON "redemption_addresses"("address");

-- CreateIndex
CREATE INDEX "redemption_addresses_address_idx" ON "redemption_addresses"("address");

-- CreateIndex
CREATE INDEX "redemption_addresses_status_idx" ON "redemption_addresses"("status");

-- CreateIndex
CREATE INDEX "redemption_addresses_chainId_idx" ON "redemption_addresses"("chainId");

-- AddForeignKey
ALTER TABLE "redemption_addresses" ADD CONSTRAINT "redemption_addresses_redemptionId_fkey" FOREIGN KEY ("redemptionId") REFERENCES "redeem_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
