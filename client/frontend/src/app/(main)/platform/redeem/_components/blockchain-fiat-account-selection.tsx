"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Coins, Building2, Check, Loader2 } from "lucide-react";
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
import { walletService, type Chain } from "@/services/wallet.service";
import { fiatAccountsService, type FiatAccount } from "@/services/fiat-accounts.service";

interface BlockchainFiatAccountSelectionProps {
  selectedChainId: string;
  selectedFiatAccountId: string | null;
  onChainSelect: (chainId: string) => void;
  onFiatAccountSelect: (account: FiatAccount) => void;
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

export function BlockchainFiatAccountSelection({
  selectedChainId,
  selectedFiatAccountId,
  onChainSelect,
  onFiatAccountSelect,
  onBack,
  onContinue,
}: BlockchainFiatAccountSelectionProps) {
  const [chains, setChains] = useState<Chain[]>([]);
  const [fiatAccounts, setFiatAccounts] = useState<FiatAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch chains and fiat accounts in parallel
        const [chainsResponse, fiatAccountsResponse] = await Promise.all([
          walletService.getActiveChains(),
          fiatAccountsService.getFiatAccounts(),
        ]);

        // Filter active chains
        const activeChains = chainsResponse.chains.filter((chain) => chain.isActive);
        setChains(activeChains);

        // Filter active fiat accounts
        const activeAccounts = fiatAccountsResponse.filter((acc) => acc.isActive);
        setFiatAccounts(activeAccounts);

        // Auto-select first blockchain if none is selected
        if (!selectedChainId && activeChains.length > 0) {
          onChainSelect(activeChains[0].chainId);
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
              Select Network & Account
            </CardTitle>
            <CardDescription className="mt-1">
              Choose your blockchain network and fiat account to receive GHS
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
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

          {/* Right Column: Fiat Account Selection */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-lg">Receive GHS In</h3>
            </div>
            {fiatAccounts.length > 0 ? (
              <div className="space-y-2">
                {fiatAccounts.map((account) => {
                  const isSelected = selectedFiatAccountId === account.id;
                  
                  return (
                    <button
                      key={account.id}
                      onClick={() => onFiatAccountSelect(account)}
                      className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50 ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-accent/50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                            <p className="font-medium truncate">{account.accountName}</p>
                            {account.isDefault && (
                              <Badge variant="secondary" className="text-xs shrink-0">
                                Default
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-xs shrink-0">
                              {account.type}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-muted-foreground">
                            {account.provider}
                          </p>
                          <p className="text-xs font-mono text-muted-foreground break-all">
                            {account.accountNumber}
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
            ) : (
              <div className="py-12 text-center border-2 border-dashed border-border rounded-lg">
                <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground mb-2">No fiat accounts found</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Please add a fiat account to receive funds
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.href = "/platform/deposit/fiat-accounts"}
                >
                  Add Fiat Account
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Continue Button */}
        {selectedChainId && selectedFiatAccountId && (
          <div className="pt-4 border-t">
            <Button
              onClick={async () => {
                if (onContinue) {
                  await onContinue();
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

