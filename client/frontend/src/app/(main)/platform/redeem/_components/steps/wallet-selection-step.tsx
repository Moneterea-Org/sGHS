"use client";

import { ArrowLeft, Wallet as WalletIcon, Check, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Wallet } from "@/services/wallet.service";
import type { Chain } from "@/services/wallet.service";
import { useWallets } from "../hooks/use-redeem-data";

interface WalletSelectionStepProps {
  selectedChain: Chain | null;
  selectedWalletId: string | null;
  onWalletSelect: (wallet: Wallet) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function WalletSelectionStep({
  selectedChain,
  selectedWalletId,
  onWalletSelect,
  onBack,
  onContinue,
}: WalletSelectionStepProps) {
  const { data: wallets = [], isLoading, error } = useWallets(selectedChain?.chainId ?? null);

  if (!selectedChain) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="py-12">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please select a chain first
            </AlertDescription>
          </Alert>
          <Button onClick={onBack} className="w-full mt-4" variant="outline">
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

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
            <AlertDescription>
              Failed to load wallets. Please try again.
            </AlertDescription>
          </Alert>
          <Button onClick={onBack} className="w-full mt-4" variant="outline">
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (wallets.length === 0) {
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
                Choose which wallet to send sGHS from
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No verified wallets found for {selectedChain.name}. Please add and verify a wallet first.
            </AlertDescription>
          </Alert>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.href = "/platform/wallets"}
            className="w-full mt-4"
          >
            Add Wallet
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
              Choose which wallet to send sGHS from on {selectedChain.name}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {wallets.map((wallet) => {
            const isSelected = selectedWalletId === wallet.id;
            
            return (
              <button
                key={wallet.id}
                onClick={() => onWalletSelect(wallet)}
                className={`group relative w-full rounded-lg border-2 p-4 text-left transition-all ${
                  isSelected
                    ? "border-primary bg-primary/5 hover:border-primary/70"
                    : "border-border hover:border-primary/50 hover:bg-accent/50"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg font-bold text-base shrink-0 ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}>
                        <WalletIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold truncate">
                            {wallet.label || "Unnamed Wallet"}
                          </h4>
                          {wallet.isDefault && (
                            <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-mono text-muted-foreground break-all">
                          {wallet.address}
                        </p>
                        {wallet.preferredChainId && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Chain: {wallet.preferredChainId}
                          </p>
                        )}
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

        {/* Continue Button */}
        {selectedWalletId && (
          <div className="pt-4 border-t">
            <Button
              onClick={onContinue}
              className="w-full"
              size="lg"
            >
              Continue to Account Selection
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

