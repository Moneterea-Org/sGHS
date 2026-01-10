"use client";

import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  useAllChainsWalletStatus,
  useActiveChains,
} from "@/hooks/use-blockchain-wallets";
import { ChainWalletStatus } from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";
import { ChainWalletCard } from "./chain-wallet-card";
import { SetupWalletsDialog } from "./setup-wallets-dialog";
import { useState } from "react";

interface WalletSetupPageClientProps {
  initialWalletStatus?: ChainWalletStatus[];
  initialActiveChains?: ActiveChain[];
}

export function WalletSetupPageClient({
  initialWalletStatus,
  initialActiveChains,
}: WalletSetupPageClientProps) {
  const [selectedChainId, setSelectedChainId] = useState<string | null>(null);
  const [isSetupDialogOpen, setIsSetupDialogOpen] = useState(false);

  // Use the query hooks for real-time updates
  const {
    data: walletStatus,
    isLoading: isLoadingStatus,
    isError: isStatusError,
    error: statusError,
  } = useAllChainsWalletStatus(
    initialWalletStatus,
    initialWalletStatus ? Date.now() : undefined
  );

  const {
    data: activeChains,
    isLoading: isLoadingChains,
    isError: isChainsError,
  } = useActiveChains(initialActiveChains);

  // Use data from query or fallback to initialData
  const currentWalletStatus = walletStatus ?? initialWalletStatus ?? [];
  const currentActiveChains = activeChains ?? initialActiveChains ?? [];

  // Show loading state only if we don't have initialData
  if ((isLoadingStatus || isLoadingChains) && !initialWalletStatus) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Loading wallet configuration...
          </p>
        </div>
      </div>
    );
  }

  if ((isStatusError || isChainsError) && currentWalletStatus.length === 0) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {statusError?.message ||
            "Failed to load wallet configuration. Please try again."}
        </AlertDescription>
      </Alert>
    );
  }

  // Create a map of chainId to wallet status for quick lookup
  const statusMap = new Map(
    currentWalletStatus.map((status) => [status.chainId, status])
  );

  // Merge active chains with wallet status
  const chainsWithStatus = currentActiveChains.map((chain) => ({
    ...chain,
    walletStatus: statusMap.get(chain.chainId) || null,
  }));

  const handleSetupClick = (chainId: string) => {
    setSelectedChainId(chainId);
    setIsSetupDialogOpen(true);
  };

  const handleSetupComplete = () => {
    setIsSetupDialogOpen(false);
    setSelectedChainId(null);
  };

  return (
    <div className="space-y-6">
      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Wallet Architecture</AlertTitle>
        <AlertDescription className="mt-2">
          <div className="space-y-2">
            <p>
              Each blockchain network requires <strong>two separate wallets</strong>:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>
                <strong>Mint Wallet</strong>: Can mint new sGHS tokens when users
                deposit fiat (has mint allowance &gt; 0)
              </li>
              <li>
                <strong>Burn Wallet</strong>: Can only burn sGHS tokens during
                redemptions (has mint allowance = 0)
              </li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">
              The master minter account (configured in backend .env) is used to
              configure these wallets on the smart contract.
            </p>
          </div>
        </AlertDescription>
      </Alert>

      {/* Chain Wallet Cards */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {chainsWithStatus.map((chain) => (
          <ChainWalletCard
            key={chain.chainId}
            chain={chain}
            walletStatus={chain.walletStatus}
            onSetupClick={() => handleSetupClick(chain.chainId)}
          />
        ))}
      </div>

      {/* Setup Dialog */}
      {selectedChainId && (
        <SetupWalletsDialog
          isOpen={isSetupDialogOpen}
          onClose={() => {
            setIsSetupDialogOpen(false);
            setSelectedChainId(null);
          }}
          chainId={selectedChainId}
          chainName={
            currentActiveChains.find((c) => c.chainId === selectedChainId)
              ?.chainName || "Unknown"
          }
          existingWalletStatus={statusMap.get(selectedChainId) || null}
          onSuccess={handleSetupComplete}
        />
      )}
    </div>
  );
}

