"use client";

import { ArrowLeft, Coins, Wallet as WalletIcon, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { Chain, Wallet } from "@/services/wallet.service";

interface MintReviewProps {
  amount: number;
  chain: Chain | null;
  wallet: Wallet | null;
  onBack: () => void;
  onMint: () => void;
  isMinting: boolean;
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

export function MintReview({
  amount,
  chain,
  wallet,
  onBack,
  onMint,
  isMinting,
}: MintReviewProps) {
  if (!chain || !wallet) {
    return null;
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
              <CheckCircle2 className="h-6 w-6 text-primary" />
              Review & Confirm
            </CardTitle>
            <CardDescription className="mt-1">
              Please review your minting details before confirming
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Amount Section */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Amount
          </h3>
          <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Converting</p>
                <p className="text-2xl font-semibold tabular-nums">
                  {formatCurrency(amount, { currency: "GHS" })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground mb-1">You'll Receive</p>
                <p className="text-2xl font-semibold tabular-nums text-primary">
                  {formatCurrency(amount, { currency: "sGHS" })}
                </p>
              </div>
            </div>
            <Separator className="my-3" />
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>Exchange Rate:</span>
              <span className="font-medium">1 GHS = 1 sGHS</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Blockchain Section */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Blockchain Network
          </h3>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-base shrink-0">
                {getChainIcon(chain)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold">{chain.name}</h4>
                  {chain.isTestnet && (
                    <Badge variant="secondary" className="text-xs">
                      Testnet
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {chain.nativeCurrency.symbol} • Chain ID: {chain.chainId}
                </p>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Wallet Section */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Receiving Wallet
          </h3>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted shrink-0">
                <WalletIcon className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold truncate">{wallet.label}</p>
                  {wallet.isDefault && (
                    <Badge variant="secondary" className="text-xs shrink-0">
                      Default
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-mono text-muted-foreground break-all">
                  {wallet.address}
                </p>
                {wallet.verifiedAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Verified {new Date(wallet.verifiedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Summary */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Amount to Mint</span>
              <span className="font-medium">{formatCurrency(amount, { currency: "GHS" })}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">sGHS to Receive</span>
              <span className="font-medium text-primary">
                {formatCurrency(amount, { currency: "sGHS" })}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold text-primary tabular-nums">
                {formatCurrency(amount, { currency: "sGHS" })}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            onClick={onBack}
            variant="outline"
            className="flex-1"
            disabled={isMinting}
          >
            Back
          </Button>
          <Button
            onClick={onMint}
            className="flex-1"
            size="lg"
            disabled={isMinting}
          >
            {isMinting ? (
              <>
                <Coins className="mr-2 h-4 w-4 animate-spin" />
                Minting...
              </>
            ) : (
              <>
                <Coins className="mr-2 h-4 w-4" />
                Confirm & Mint
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

