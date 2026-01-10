import { blockchainWalletsServerService } from "@/services/blockchain-wallets.server";
import { WalletSetupPageClient } from "./_components/wallet-setup-page-client";
import { ChainWalletStatus } from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";

export default async function WalletSetupPage() {
  // Fetch initial data server-side
  let initialWalletStatus: ChainWalletStatus[] = [];
  let initialActiveChains: ActiveChain[] = [];

  try {
    [initialWalletStatus, initialActiveChains] = await Promise.all([
      blockchainWalletsServerService.getAllChainsWalletStatus(),
      blockchainWalletsServerService.getActiveChains(),
    ]);
  } catch (error) {
    console.error("Failed to fetch wallet setup data server-side:", error);
    // If server-side fetch fails, initial data will be empty arrays
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-7xl mx-auto px-4 pb-8">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Blockchain Wallet Setup
          </h1>
          <p className="text-muted-foreground">
            Configure mint and burn wallets for each blockchain network. Each
            chain requires two separate wallets: one for minting new tokens and
            one for burning tokens during redemptions.
          </p>
        </div>
        <WalletSetupPageClient
          initialWalletStatus={initialWalletStatus}
          initialActiveChains={initialActiveChains}
        />
      </div>
    </div>
  );
}

