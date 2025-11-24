"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle, Copy, ArrowRight, History, Coins, ExternalLink, AlertTriangle, QrCode } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

interface RedeemSuccessClientProps {
  redeemId: string;
}

export function RedeemSuccessClient({ redeemId }: RedeemSuccessClientProps) {
  const [confirmData, setConfirmData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // In a real implementation, you would fetch the redemption details using redeemId
    // For now, we'll use localStorage or pass it from the previous step
    // This is a placeholder - you should fetch from API
    const storedData = localStorage.getItem(`redeem_${redeemId}`);
    if (storedData) {
      try {
        setConfirmData(JSON.parse(storedData));
      } catch (e) {
        console.error("Failed to parse stored redemption data:", e);
      }
    }
    setIsLoading(false);
  }, [redeemId]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  if (isLoading || !confirmData) {
    return (
      <Card className="w-full border-none shadow-lg">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <Coins className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Loading redemption details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { burnAddress, amountToSend, youWillReceive, instructions, warnings, fees, blockExplorer, expiresAt } = confirmData;

  return (
    <Card className="w-full border-none shadow-lg">
      <CardHeader className="text-center pb-2">
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-green-100 p-3 dark:bg-green-900/20">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-500" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-500">
          Redemption Initiated!
        </CardTitle>
        <CardDescription className="text-base mt-2">
          Send your sGHS tokens to the burn address below to complete your redemption
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Redemption ID */}
        <div className="bg-muted/50 p-4 rounded-lg border space-y-1 text-center">
          <p className="text-sm text-muted-foreground">Redemption ID</p>
          <div className="flex items-center justify-center gap-2">
            <code className="font-mono font-semibold text-lg">{redeemId}</code>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => copyToClipboard(redeemId)}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Burn Address */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Burn Address
          </h3>
          <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">Network: {burnAddress.chainName}</p>
              <Badge variant="destructive">{burnAddress.network}</Badge>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <code className="font-mono text-sm font-semibold flex-1 break-all">
                {burnAddress.address}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => copyToClipboard(burnAddress.address)}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            {blockExplorer && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-2"
                asChild
              >
                <a href={blockExplorer} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-3 w-3" />
                  View on Block Explorer
                </a>
              </Button>
            )}
          </div>
        </div>

        <Separator />

        {/* Amount to Send */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Amount to Send
          </h3>
          <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-2xl font-semibold tabular-nums text-center">
              {amountToSend.displayAmount}
            </p>
            <p className="text-xs text-muted-foreground text-center mt-1">
              Send exactly this amount to the burn address
            </p>
          </div>
        </div>

        <Separator />

        {/* You Will Receive */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            You Will Receive
          </h3>
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-2xl font-semibold tabular-nums text-primary text-center mb-2">
              {youWillReceive.displayAmount}
            </p>
            <div className="text-center space-y-1">
              <p className="text-sm font-medium">{youWillReceive.account.accountName}</p>
              <p className="text-xs text-muted-foreground">{youWillReceive.account.provider}</p>
              <p className="text-xs font-mono text-muted-foreground">{youWillReceive.account.accountNumber}</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Instructions */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
            Instructions
          </h3>
          <div className="space-y-2">
            {instructions.map((instruction: string, index: number) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <span className="font-medium text-primary shrink-0">{index + 1}.</span>
                <span className="text-muted-foreground">{instruction}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Warnings */}
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {warnings.map((warning: string, index: number) => (
                <p key={index} className="text-sm">{warning}</p>
              ))}
            </div>
          </AlertDescription>
        </Alert>

        {/* Fees */}
        <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Processing Fee ({fees.processingFeeRate})</span>
              <span className="font-medium">{formatCurrency(fees.processingFee, { currency: youWillReceive.currency })}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Gas Fee</span>
              <span className="font-medium">{fees.gasFee}</span>
            </div>
          </div>
        </div>

        {/* Expiry */}
        {expiresAt && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              This redemption expires on {new Date(expiresAt).toLocaleString()}
            </AlertDescription>
          </Alert>
        )}

        {/* Next Steps */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground text-center">
            What would you like to do next?
          </h4>
          
          <Button className="w-full" variant="outline" asChild>
            <Link href="/platform/redeem">
              <Coins className="mr-2 h-4 w-4" />
              Redeem More sGHS Tokens
            </Link>
          </Button>

          <Button className="w-full" variant="outline" asChild>
            <Link href="/platform/stats/transaction-history">
              <History className="mr-2 h-4 w-4" />
              View Transaction History
            </Link>
          </Button>
        </div>
      </CardContent>
      <CardFooter className="justify-center pb-6">
        <Button variant="link" asChild className="text-muted-foreground">
          <Link href="/platform/dashboard">
            Return to Dashboard <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

