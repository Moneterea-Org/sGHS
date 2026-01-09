"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Wallet as WalletIcon, Plus, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { walletService, type Wallet, type Chain } from "@/services/wallet.service";

interface WalletSelectionProps {
  chainId: string;
  selectedWalletId: string | null;
  onSelect: (wallet: Wallet) => void;
  onAddNew: () => void;
  onBack: () => void;
}

// Helper to format wallet address for display
function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletSelection({
  chainId,
  selectedWalletId,
  onSelect,
  onAddNew,
  onBack,
}: WalletSelectionProps) {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chain, setChain] = useState<Chain | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch wallets and chain info in parallel
        const [walletsResponse, chainsResponse] = await Promise.all([
          walletService.getWallets(),
          walletService.getActiveChains(),
        ]);

        // Filter verified wallets for the selected chain
        const verifiedWallets = walletsResponse.wallets.filter(
          (w) => w.isVerified && w.isActive && w.preferredChainId === chainId
        );

        setWallets(verifiedWallets);

        // Get chain info
        const foundChain = chainsResponse.chains.find((c) => c.chainId === chainId);
        setChain(foundChain || null);
      } catch (err: any) {
        console.error("Failed to fetch wallets:", err);
        setError(err?.response?.data?.message || "Failed to load wallets");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [chainId]);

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
          <p className="text-sm text-muted-foreground text-center">{error}</p>
          <Button onClick={onAddNew} className="w-full mt-4" variant="outline">
            Add New Wallet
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
              <WalletIcon className="h-6 w-6 text-primary" />
              Select Wallet
            </CardTitle>
            <CardDescription className="mt-1">
              Choose a verified wallet or add a new one
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Chain Info */}
        {chain && (
          <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-sm text-muted-foreground">
              Network: <span className="font-medium text-foreground">{chain.name}</span>
            </p>
          </div>
        )}

        {/* Existing Wallets */}
        {wallets.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Your Verified Wallets</p>
            <div className="space-y-2">
              {wallets.map((wallet) => {
                const isSelected = selectedWalletId === wallet.id;
                
                return (
                  <button
                    key={wallet.id}
                    onClick={() => onSelect(wallet)}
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
                            <Badge variant="secondary" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs font-mono text-muted-foreground">
                          {formatAddress(wallet.address)}
                        </p>
                        {wallet.verifiedAt && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Verified {new Date(wallet.verifiedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center">
            <WalletIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-2">No verified wallets found</p>
            <p className="text-xs text-muted-foreground">
              Add a new wallet to continue
            </p>
          </div>
        )}

        {/* Add New Wallet Button */}
        <div className="pt-4 border-t">
          <Button
            onClick={onAddNew}
            variant="outline"
            className="w-full"
            size="lg"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add New Wallet
          </Button>
        </div>

        {/* Continue Button */}
        {selectedWalletId && (
          <Button
            onClick={() => {
              const selectedWallet = wallets.find((w) => w.id === selectedWalletId);
              if (selectedWallet) {
                onSelect(selectedWallet);
              }
            }}
            className="w-full"
            size="lg"
          >
            Continue with Selected Wallet
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

