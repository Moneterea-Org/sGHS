"use client";

import { ArrowLeft, Coins, Check, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type { TokenBalancePerChain } from "@/services/balances.service";
import { useChains } from "./hooks/use-redeem-data";
import type { Chain } from "@/services/wallet.service";

interface ChainSelectionStepProps {
  selectedChainId: string;
  onChainSelect: (chain: Chain) => void;
  onBack: () => void;
  perChainBalances?: TokenBalancePerChain[];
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

export function ChainSelectionStep({
  selectedChainId,
  onChainSelect,
  onBack,
  perChainBalances = [],
}: ChainSelectionStepProps) {
  const { data: allChains = [], isLoading, error } = useChains();

  // Filter to only show chains with balances
  const chains = allChains.filter((chain) => {
    const balance = perChainBalances.find((b) => b.chainId === chain.chainId);
    return (balance?.balance ?? 0) > 0;
  });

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
            <AlertDescription>{String(error)}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (chains.length === 0) {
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
                Select Blockchain Network
              </CardTitle>
              <CardDescription className="mt-1">
                Choose which chain to redeem from
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No chains with available balance found. Please mint tokens first before redeeming.
            </AlertDescription>
          </Alert>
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
              Select Blockchain Network
            </CardTitle>
            <CardDescription className="mt-1">
              Choose which chain to redeem from. Your balance on each chain is shown below.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {chains.map((chain) => {
            const isSelected = selectedChainId === chain.chainId;
            const chainBalance = perChainBalances.find(
              (b) => b.chainId === chain.chainId
            );
            const balance = chainBalance?.balance || 0;
            
            return (
              <button
                key={chain.chainId}
                onClick={() => onChainSelect(chain)}
                className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all ${
                  isSelected
                    ? "border-primary bg-primary/5 hover:border-primary/70"
                    : "border-border hover:border-primary/50 hover:bg-accent/50"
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
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{chain.name}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {chain.isTestnet ? "Testnet" : "Mainnet"} • Chain ID: {chain.chainId}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          Available Balance:
                        </p>
                        <p className="text-sm font-semibold tabular-nums text-primary">
                          {formatCurrency(balance, { currency: "sGHS" })}
                        </p>
                      </div>
                    </div>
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
      </CardContent>
    </Card>
  );
}

