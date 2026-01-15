import { getBalancesServer } from "@/lib/api/balances.server";
import { getActiveChainsServer } from "@/lib/api/wallets.server";
import { getWalletsServer } from "@/lib/api/wallets.server";
import { getFiatAccountsServer } from "@/lib/api/fiat-accounts.server";
import { RedeemFormClient } from "./_components/redeem-form-client";

export default async function RedeemPage() {
  const [balances, chains, wallets, fiatAccounts] = await Promise.all([
    getBalancesServer(),
    getActiveChainsServer(),
    getWalletsServer(),
    getFiatAccountsServer(),
  ]);

  const initialDataUpdatedAt = Date.now();

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <RedeemFormClient
        initialBalances={balances}
        initialChains={chains}
        initialWallets={wallets}
        initialFiatAccounts={fiatAccounts}
        initialDataUpdatedAt={initialDataUpdatedAt}
      />
    </div>
  );
}
