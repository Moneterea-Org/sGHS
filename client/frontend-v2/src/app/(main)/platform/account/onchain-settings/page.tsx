import { getBalancesServer } from "@/lib/api/balances.server";
import { getBurnAddressesServer } from "@/lib/api/blockchain-config.server";
import { getActiveChainsServer } from "@/lib/api/wallets.server";
import { OnchainSettingsClient } from "./_components/onchain-settings-client";

export default async function OnchainSettingsPage() {
  const [initialBalances, initialChains, initialBurnAddresses] = await Promise.all([
    getBalancesServer(),
    getActiveChainsServer(),
    getBurnAddressesServer(),
  ]);

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <OnchainSettingsClient
        initialBalances={initialBalances}
        initialChains={initialChains}
        initialBurnAddresses={initialBurnAddresses}
        initialDataUpdatedAt={Date.now()}
      />
    </div>
  );
}
