"use client";

import type { BalancesResponse } from "@/lib/api/balances";
import type { BurnAddress } from "@/lib/api/blockchain-config";
import type { Chain } from "@/lib/api/wallets";
import { BurnAddressesCard } from "./burn-addresses-card";
import { OnchainBalanceCard } from "./onchain-balance-card";
import { SupportedNetworksCard } from "./supported-networks-card";
import { WalletBalanceLookupCard } from "./wallet-balance-lookup-card";

interface OnchainSettingsClientProps {
  initialBalances: BalancesResponse | null;
  initialChains: Chain[];
  initialBurnAddresses: BurnAddress[];
  initialDataUpdatedAt: number;
}

export function OnchainSettingsClient({
  initialBalances,
  initialChains,
  initialBurnAddresses,
  initialDataUpdatedAt,
}: OnchainSettingsClientProps) {
  const chainExplorerMap: Record<string, string> = {};
  for (const chain of initialChains) {
    const url = chain.blockExplorer ?? chain.explorerUrl;
    if (url && typeof url === "string") chainExplorerMap[chain.chainId] = url;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">On-chain</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          View your on-chain sGHS balance by network, supported chains, and look up any wallet
          balance. Redemption addresses below.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <OnchainBalanceCard
            initialData={initialBalances}
            initialDataUpdatedAt={initialDataUpdatedAt}
            chainExplorerMap={chainExplorerMap}
          />
          <SupportedNetworksCard initialData={initialChains} />
        </div>
        <div className="flex min-h-0 flex-col lg:h-full">
          <WalletBalanceLookupCard chains={initialChains} />
        </div>
      </div>

      <BurnAddressesCard initialData={initialBurnAddresses} />
    </div>
  );
}
