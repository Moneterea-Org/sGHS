"use client";

import { ArrowLeft, Coins, Building2, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type { Chain } from "@/services/wallet.service";
import type { FiatAccount } from "@/services/fiat-accounts.service";
import type { RedeemInitializeResponse } from "@/services/redeem.service";

interface RedeemReviewProps {
  amount: number;
  chain: Chain | null;
  fiatAccount: FiatAccount | null;
  initializeData: RedeemInitializeResponse | null;
  onBack: () => void;
  onConfirm: () => void;
  isConfirming: boolean;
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

export function RedeemReview({
  amount,
  chain,
  fiatAccount,
  initializeData,
  onBack,
  onConfirm,
  isConfirming,
}: RedeemReviewProps) {
  if (!chain || !fiatAccount || !initializeData) {
    return (
      <Card className="border-none shadow-lg">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Loading review details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { preview, details, fees, timeline } = initializeData;

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
            disabled={isConfirming}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              Review & Confirm
            </CardTitle>
            <CardDescription className="mt-1">
              Please review your redemption details before confirming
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
                <p className="text-sm text-muted-foreground mb-1">Redeeming</p>
                <p className="text-2xl font-semibold tabular-nums">
                  {formatCurrency(amount, { currency: "sGHS" })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground mb-1">You'll Receive</p>
                <p className="text-2xl font-semibold tabular-nums text-primary">
                  {formatCurrency(preview.fiatAmount, { currency: preview.currency })}
                </p>
              </div>
            </div>
            <Separator className="my-3" />
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Processing Fee ({fees.processingFeeRate})</span>
                <span className="font-medium text-destructive">
                  -{formatCurrency(preview.processingFee, { currency: preview.currency })}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Exchange Rate</span>
                <span className="font-medium">1 sGHS = {preview.exchangeRate} {preview.currency}</span>
              </div>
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
                {details.fromWallet && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      From Wallet:
                    </p>
                    <p className="text-xs font-mono text-muted-foreground break-all">
                      {details.fromWallet.label} ({details.fromWallet.address})
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Fiat Account Section */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Receiving Account
          </h3>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted shrink-0">
                <Building2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold truncate">{details.toAccount.accountName}</p>
                  {fiatAccount.isDefault && (
                    <Badge variant="secondary" className="text-xs shrink-0">
                      Default
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs shrink-0">
                    {details.toAccount.type}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  {details.toAccount.provider}
                </p>
                <p className="text-xs font-mono text-muted-foreground break-all">
                  {details.toAccount.accountNumber}
                </p>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Timeline */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Process Timeline
          </h3>
          <div className="p-4 rounded-lg bg-muted/30 border border-border/50 space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <span className="font-medium text-primary">1.</span>
              <span className="text-muted-foreground">{timeline.step1}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <span className="font-medium text-primary">2.</span>
              <span className="text-muted-foreground">{timeline.step2}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <span className="font-medium text-primary">3.</span>
              <span className="text-muted-foreground">{timeline.step3}</span>
            </div>
            <Separator className="my-2" />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Estimated Time</span>
              <span className="font-medium">{timeline.totalTime}</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Summary */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Amount to Redeem</span>
              <span className="font-medium">{formatCurrency(amount, { currency: "sGHS" })}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Processing Fee</span>
              <span className="font-medium text-destructive">
                -{formatCurrency(preview.processingFee, { currency: preview.currency })}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total You'll Receive</span>
              <span className="text-xl font-bold text-primary tabular-nums">
                {formatCurrency(preview.fiatAmount, { currency: preview.currency })}
              </span>
            </div>
          </div>
        </div>

        {/* Warning Alert */}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Important:</strong> {initializeData.message}
          </AlertDescription>
        </Alert>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            onClick={onBack}
            variant="outline"
            className="flex-1"
            disabled={isConfirming}
          >
            Back
          </Button>
          <Button
            onClick={onConfirm}
            className="flex-1"
            size="lg"
            disabled={isConfirming}
          >
            {isConfirming ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Confirming...
              </>
            ) : (
              <>
                <Coins className="mr-2 h-4 w-4" />
                Confirm & Get Burn Address
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

