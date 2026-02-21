import { getBalancesServer } from "@/lib/api/balances.server";
import { getActiveChainsServer } from "@/lib/api/wallets.server";
import { OnchainSettingsClient } from "./_components/onchain-settings-client";

export default async function OnchainSettingsPage() {
  const [initialBalances, initialChains] = await Promise.all([
    getBalancesServer(),
    getActiveChainsServer(),
  ]);

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <OnchainSettingsClient
        initialBalances={initialBalances}
        initialChains={initialChains}
        initialDataUpdatedAt={Date.now()}
      />
    </div>
  );
}
