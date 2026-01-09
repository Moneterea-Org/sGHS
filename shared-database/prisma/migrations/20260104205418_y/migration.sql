-- CreateEnum
CREATE TYPE "TokenType" AS ENUM ('STABLECOIN', 'NATIVE', 'OTHER');

-- CreateTable
CREATE TABLE "blockchain_settings" (
    "id" TEXT NOT NULL,
    "defaultChain" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "blockchain_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smart_contracts" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "chainName" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "isTestnet" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "smart_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chain_configurations" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "chainIdHex" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "rpcUrl" TEXT NOT NULL,
    "rpcUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "nativeCurrencyName" TEXT NOT NULL,
    "nativeCurrencySymbol" TEXT NOT NULL,
    "nativeCurrencyDecimals" INTEGER NOT NULL,
    "blockExplorer" TEXT NOT NULL,
    "blockExplorerApi" TEXT,
    "isTestnet" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "gasPriceMin" TEXT,
    "gasPriceMax" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "chain_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "token_configurations" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "decimals" INTEGER NOT NULL,
    "type" "TokenType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "token_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blockchain_settings_id_key" ON "blockchain_settings"("id");

-- CreateIndex
CREATE UNIQUE INDEX "smart_contracts_contractAddress_key" ON "smart_contracts"("contractAddress");

-- CreateIndex
CREATE INDEX "smart_contracts_chainId_idx" ON "smart_contracts"("chainId");

-- CreateIndex
CREATE INDEX "smart_contracts_contractAddress_idx" ON "smart_contracts"("contractAddress");

-- CreateIndex
CREATE INDEX "smart_contracts_isActive_idx" ON "smart_contracts"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "chain_configurations_chainId_key" ON "chain_configurations"("chainId");

-- CreateIndex
CREATE INDEX "chain_configurations_chainId_idx" ON "chain_configurations"("chainId");

-- CreateIndex
CREATE INDEX "chain_configurations_isActive_idx" ON "chain_configurations"("isActive");

-- CreateIndex
CREATE INDEX "chain_configurations_shortName_idx" ON "chain_configurations"("shortName");

-- CreateIndex
CREATE UNIQUE INDEX "token_configurations_symbol_key" ON "token_configurations"("symbol");

-- CreateIndex
CREATE INDEX "token_configurations_symbol_idx" ON "token_configurations"("symbol");

-- CreateIndex
CREATE INDEX "token_configurations_isActive_idx" ON "token_configurations"("isActive");

-- AddForeignKey
ALTER TABLE "blockchain_settings" ADD CONSTRAINT "blockchain_settings_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blockchain_settings" ADD CONSTRAINT "blockchain_settings_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smart_contracts" ADD CONSTRAINT "smart_contracts_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smart_contracts" ADD CONSTRAINT "smart_contracts_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chain_configurations" ADD CONSTRAINT "chain_configurations_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chain_configurations" ADD CONSTRAINT "chain_configurations_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_configurations" ADD CONSTRAINT "token_configurations_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_configurations" ADD CONSTRAINT "token_configurations_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
