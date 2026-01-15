import { getBalancesServer } from "@/lib/api/balances.server";
import { getActiveChainsServer } from "@/lib/api/wallets.server";
import { getWalletsServer } from "@/lib/api/wallets.server";
import { getDefaultFiatAccountServer } from "@/lib/api/fiat-accounts.server";
import { MintFormClient } from "./_components/mint-form-client";

export default async function MintPage() {
  const [balances, chains, wallets, defaultFiatAccount] = await Promise.all([
    getBalancesServer(),
    getActiveChainsServer(),
    getWalletsServer(),
    getDefaultFiatAccountServer("BANK"), // Use BANK as default for minting
  ]);

  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <MintFormClient
        initialBalances={balances}
        initialChains={chains}
        initialWallets={wallets}
        defaultFiatAccount={defaultFiatAccount}
        initialDataUpdatedAt={initialDataUpdatedAt}
      />
    </div>
  );
}
