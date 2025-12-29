"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Coins, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { walletService, type Chain } from "@/services/wallet.service";

interface BlockchainSelectionProps {
  selectedChainId: string;
  onSelect: (chainId: string) => void;
  onBack: () => void;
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

export function BlockchainSelection({
  selectedChainId,
  onSelect,
  onBack,
}: BlockchainSelectionProps) {
  const [chains, setChains] = useState<Chain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchChains = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await walletService.getActiveChains();
      
      // Service normalizes response to always have chains property
      if (!response || !Array.isArray(response.chains)) {
        throw new Error("Invalid response format from server");
      }
      
      const activeChains = response.chains.filter((chain) => chain.isActive);
      
      if (activeChains.length === 0) {
        setError("No active chains available. Please contact support.");
      } else {
        setChains(activeChains);
      }
    } catch (err: any) {
      console.error("Failed to fetch chains:", err);
      console.error("Error details:", {
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        statusText: err?.response?.statusText,
      });
      
      let errorMessage = "Failed to load chains. Please try again.";
      
      if (err?.response?.status === 404) {
        errorMessage = "Chains endpoint not found. Please contact support.";
      } else if (err?.response?.status === 401 || err?.response?.status === 403) {
        errorMessage = "Authentication required. Please log in again.";
      } else if (err?.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err?.message) {
        errorMessage = err.message;
      } else if (err?.response?.statusText) {
        errorMessage = err.response.statusText;
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChains();
  }, []);

  const selectedChain = chains.find((c) => c.chainId === selectedChainId);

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
                Select Blockchain
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="py-12 space-y-4">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button
            onClick={fetchChains}
            className="w-full"
            variant="outline"
          >
            Retry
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
              Select Blockchain
            </CardTitle>
            <CardDescription className="mt-1">
              Choose the blockchain network for your sGHS tokens
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {chains.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-muted-foreground">No active chains available</p>
            <Button
              onClick={fetchChains}
              className="mt-4"
              variant="outline"
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chains.map((chain) => {
            const isSelected = selectedChainId === chain.chainId;
            
            return (
              <button
                key={chain.chainId}
                onClick={() => onSelect(chain.chainId)}
                className={`group relative rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50 ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-accent/50"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-lg font-bold text-lg ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}>
                        {getChainIcon(chain)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{chain.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {chain.isTestnet ? "Testnet" : "Mainnet"}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      {chain.nativeCurrency.symbol} • Chain ID: {chain.chainId}
                    </p>
                  </div>
                  {isSelected && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-4 w-4" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
          </div>
        )}

        {selectedChainId && selectedChain && (
          <div className="mt-6">
            <Button
              onClick={() => onSelect(selectedChainId)}
              className="w-full"
              size="lg"
            >
              Continue with {selectedChain.name}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

