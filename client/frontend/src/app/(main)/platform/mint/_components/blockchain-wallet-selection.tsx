"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Coins, Wallet as WalletIcon, Plus, Check, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { walletService, type Wallet, type Chain } from "@/services/wallet.service";

interface BlockchainWalletSelectionProps {
  selectedChainId: string;
  selectedWalletId: string | null;
  onChainSelect: (chainId: string) => void;
  onWalletSelect: (wallet: Wallet) => void;
  onAddNewWallet: () => void;
  onBack: () => void;
  onContinue?: () => void | Promise<void>;
}

// Helper to get chain icon/abbreviation
function getChainIcon(chain: Chain): string {
  const shortName = chain.shortName.toLowerCase();
  if (shortName.includes("base")) return "BASE";
  if (shortName.includes("ethereum")) return "ETH";
  if (shortName.includes("polygon")) return "MAT";
  if (shortName.includes("bsc") || shortName.includes("bnb")) return "BNB";
  if (shortName.includes("arbitrum")) return "ARB";
  return chain.name.substring(0, 4).toUpperCase();
}

// Helper to format wallet address for display
function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function BlockchainWalletSelection({
  selectedChainId,
  selectedWalletId,
  onChainSelect,
  onWalletSelect,
  onAddNewWallet,
  onBack,
  onContinue,
}: BlockchainWalletSelectionProps) {
  const [chains, setChains] = useState<Chain[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllWallets, setShowAllWallets] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch chains and wallets in parallel
        const [chainsResponse, walletsResponse] = await Promise.all([
          walletService.getActiveChains(),
          walletService.getWallets(),
        ]);

        // Filter active chains
        const activeChains = chainsResponse.chains.filter((chain) => chain.isActive);
        setChains(activeChains);

        // Filter verified wallets (will be filtered by chain when chain is selected)
        const verifiedWallets = walletsResponse.wallets.filter(
          (w) => w.isVerified && w.isActive
        );
        setWallets(verifiedWallets);

        // Auto-select first blockchain if none is selected
        if (!selectedChainId && activeChains.length > 0) {
          const firstChain = activeChains[0];
          onChainSelect(firstChain.chainId);
        }
      } catch (err: any) {
        console.error("Failed to fetch data:", err);
        setError(err?.response?.data?.message || "Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Don't auto-select wallet - user must manually select and click continue
  // This gives user control over when to proceed to review

  // Filter wallets by selected chain
  const filteredWallets = selectedChainId
    ? wallets.filter((w) => w.preferredChainId === selectedChainId)
    : [];

  // Get default wallet for selected chain
  const defaultWallet = filteredWallets.find((w) => w.isDefault) || filteredWallets[0];
  
  // Wallets to display: show only default if not expanded, otherwise show all
  const walletsToDisplay = showAllWallets ? filteredWallets : (defaultWallet ? [defaultWallet] : []);
  
  // Check if there are more wallets to show
  const hasMoreWallets = filteredWallets.length > 1;

  if (isLoading) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="py-12">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={onBack} className="w-full mt-4" variant="outline">
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <Coins className="h-6 w-6 text-primary" />
              Select Blockchain & Wallet
            </CardTitle>
            <CardDescription className="mt-1">
              Choose your blockchain network and wallet address
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Wallet Button */}
        <div className="flex justify-end">
          <Button
            onClick={onAddNewWallet}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add New Wallet
          </Button>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Blockchain Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Coins className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-lg">Blockchain Network</h3>
            </div>
            <div className="space-y-2">
              {chains.map((chain) => {
                const isSelected = selectedChainId === chain.chainId;
                
                return (
                  <button
                    key={chain.chainId}
                    onClick={() => onChainSelect(chain.chainId)}
                    className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50 ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-lg font-bold text-base shrink-0 ${
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}>
                            {getChainIcon(chain)}
                          </div>
                          <div>
                            <h4 className="font-semibold">{chain.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              {chain.isTestnet ? "Testnet" : "Mainnet"}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {chain.nativeCurrency.symbol} • Chain ID: {chain.chainId}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Wallet Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <WalletIcon className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-lg">Wallet Address</h3>
            </div>
            {selectedChainId ? (
              walletsToDisplay.length > 0 ? (
                <div className="space-y-2">
                  {walletsToDisplay.map((wallet) => {
                    const isSelected = selectedWalletId === wallet.id;
                    
                    return (
                      <button
                        key={wallet.id}
                        onClick={() => {
                          // Just set selection, don't navigate yet
                          // User will click "Continue" button to proceed
                          if (selectedWalletId !== wallet.id) {
                            // We need to update the parent's form state
                            // But we don't have direct access, so we'll use a callback
                            // Actually, let's just call onWalletSelect but modify it to not navigate
                            // Or better: create a separate handler for selection vs navigation
                            onWalletSelect(wallet);
                          }
                        }}
                        className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50 ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-accent/50"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <WalletIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                              <p className="font-medium truncate">{wallet.label}</p>
                              {wallet.isDefault && (
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  Default
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs font-mono text-muted-foreground break-all">
                              {formatAddress(wallet.address)}
                            </p>
                            {wallet.verifiedAt && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Verified {new Date(wallet.verifiedAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          {isSelected && (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  
                  {/* View More / View Less Button */}
                  {hasMoreWallets && (
                    <Button
                      onClick={() => setShowAllWallets(!showAllWallets)}
                      variant="ghost"
                      size="sm"
                      className="w-full gap-2"
                    >
                      {showAllWallets ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          View Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          View More ({filteredWallets.length - 1} more)
                        </>
                      )}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="py-12 text-center border-2 border-dashed border-border rounded-lg">
                  <WalletIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-sm text-muted-foreground mb-2">No verified wallets</p>
                  <p className="text-xs text-muted-foreground mb-4">
                    for this blockchain network
                  </p>
                  <Button
                    onClick={onAddNewWallet}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Wallet
                  </Button>
                </div>
              )
            ) : (
              <div className="py-12 text-center border-2 border-dashed border-border rounded-lg">
                <WalletIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground">
                  Select a blockchain network first
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Continue Button */}
        {selectedChainId && selectedWalletId && (
          <div className="pt-4 border-t">
            <Button
              onClick={async () => {
                if (onContinue) {
                  await onContinue();
                } else {
                  // Fallback to old behavior if onContinue not provided
                  const selectedWallet = filteredWallets.find((w) => w.id === selectedWalletId);
                  if (selectedWallet) {
                    onWalletSelect(selectedWallet);
                  }
                }
              }}
              className="w-full"
              size="lg"
            >
              Continue to Review
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

