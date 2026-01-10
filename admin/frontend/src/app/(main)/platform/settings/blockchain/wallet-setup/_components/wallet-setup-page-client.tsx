"use client";

import { useState } from "react";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAllChainsWalletStatus } from "@/hooks/use-blockchain-wallets";
import { ChainWalletStatus } from "@/types/blockchain-wallets";

import { ChainWalletCard } from "./chain-wallet-card";
import { SetupWalletsDialog } from "./setup-wallets-dialog";

interface WalletSetupPageClientProps {
  initialWalletStatus?: ChainWalletStatus[];
}

export function WalletSetupPageClient({
  initialWalletStatus,
}: WalletSetupPageClientProps) {
  const [selectedChainId, setSelectedChainId] = useState<string | null>(null);
  const [isSetupDialogOpen, setIsSetupDialogOpen] = useState(false);

  // Single query hook that returns both chain info and wallet status
  const {
    data: walletStatus,
    isLoading: isLoadingStatus,
    isError: isStatusError,
    error: statusError,
  } = useAllChainsWalletStatus(
    initialWalletStatus,
    initialWalletStatus ? Date.now() : undefined,
  );

  // Use data from query or fallback to initialData
  const currentWalletStatus = walletStatus ?? initialWalletStatus ?? [];

  // Show loading state only if we don't have initialData
  if (isLoadingStatus && !initialWalletStatus) {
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

  if (isStatusError && currentWalletStatus.length === 0) {
    const errorMessage =
      statusError instanceof Error
        ? statusError.message
        : "Failed to load wallet configuration. Please try again.";
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{errorMessage}</AlertDescription>
      </Alert>
    );
  }

  // ChainWalletStatus already contains all chain info, so we can use it directly
  const chainsWithStatus = currentWalletStatus.map((status) => ({
    chainId: status.chainId,
    chainName: status.chainName,
    isTestnet: status.isTestnet,
    walletStatus: status,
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
        <AlertTitle>Burn Wallet Architecture</AlertTitle>
        <AlertDescription className="mt-2">
          <div className="space-y-2">
            <p>
              Each blockchain network requires a <strong>burn wallet</strong>{" "}
              for processing redemptions:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>
                <strong>Master Minter</strong>: A single master minter account{" "}
                (configured in backend .env) is used across all chains for
                minting operations
              </li>
              <li>
                <strong>Burn Wallet</strong>: Configured per-chain, can only{" "}
                burn sGHS tokens during redemptions (configured as minter with 0
                allowance for burn-only)
              </li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">
              The burn wallet will be configured on-chain (as a minter) and
              stored in the database. The private key must be set in the backend
              environment variable:{" "}
              <code className="bg-muted px-1 py-0.5 rounded">
                BURN_WALLET_PRIVATE_KEY_{"{CHAIN_ID}"}
              </code>
            </p>
          </div>
        </AlertDescription>
      </Alert>

      {/* Chain Wallet Cards */}
      <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4">
        {chainsWithStatus.map((chain) => (
          <ChainWalletCard
            key={chain.chainId}
            chain={{
              chainId: chain.chainId,
              chainName: chain.chainName,
              isTestnet: chain.isTestnet,
            }}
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
            currentWalletStatus.find((c) => c.chainId === selectedChainId)
              ?.chainName ?? "Unknown"
          }
          existingWalletStatus={
            currentWalletStatus.find((c) => c.chainId === selectedChainId) ??
            null
          }
          onSuccess={handleSetupComplete}
        />
      )}
    </div>
  );
}
