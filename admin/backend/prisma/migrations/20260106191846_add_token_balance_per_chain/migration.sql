-- CreateTable
CREATE TABLE "token_balances_per_chain" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "platformMinted" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "platformBurned" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "netPlatformBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "actualBalance" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncedBalance" DECIMAL(30,2),
    "balanceDiscrepancy" DECIMAL(30,2) NOT NULL DEFAULT 0,
    "balanceVersion" INTEGER NOT NULL DEFAULT 0,
    "lastTransactionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tokenBalanceId" TEXT,

    CONSTRAINT "token_balances_per_chain_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "token_balances_per_chain_userId_idx" ON "token_balances_per_chain"("userId");

-- CreateIndex
CREATE INDEX "token_balances_per_chain_chainId_idx" ON "token_balances_per_chain"("chainId");

-- CreateIndex
CREATE INDEX "token_balances_per_chain_userId_chainId_idx" ON "token_balances_per_chain"("userId", "chainId");

-- CreateIndex
CREATE UNIQUE INDEX "token_balances_per_chain_userId_chainId_key" ON "token_balances_per_chain"("userId", "chainId");

-- AddForeignKey
ALTER TABLE "token_balances_per_chain" ADD CONSTRAINT "token_balances_per_chain_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_balances_per_chain" ADD CONSTRAINT "token_balances_per_chain_tokenBalanceId_fkey" FOREIGN KEY ("tokenBalanceId") REFERENCES "token_balances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
