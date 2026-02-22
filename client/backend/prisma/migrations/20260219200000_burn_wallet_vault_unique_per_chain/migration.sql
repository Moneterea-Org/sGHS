-- One burn wallet (vault) per chain: same vault address can appear once per chainId.
-- Drop global unique on address, add compound unique on (chainId, address).

ALTER TABLE "burn_wallets" DROP CONSTRAINT IF EXISTS "burn_wallets_address_key";
CREATE UNIQUE INDEX "burn_wallets_chain_id_address_key" ON "burn_wallets"("chainId", "address");
