"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle, Copy, ArrowRight, History, Coins, ExternalLink, AlertTriangle, Loader2, Clock, XCircle } from "lucide-react";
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
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/utils";
import { useRedemptionStatus } from "@/hooks/use-redeem";

interface RedeemSuccessClientProps {
  redeemId: string;
}

export function RedeemSuccessClient({ redeemId }: RedeemSuccessClientProps) {
  const [confirmData, setConfirmData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Poll for status updates
  const { data: statusData, isLoading: isStatusLoading } = useRedemptionStatus(redeemId, !!redeemId);

  useEffect(() => {
    // Load initial confirm data from localStorage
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
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Loading redemption details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { burnAddress, amountToSend, youWillReceive, instructions, warnings, fees, blockExplorer, expiresAt } = confirmData;

  // Use status data if available, otherwise use confirm data
  const currentStatus = statusData || null;
  const displayBurnAddress = currentStatus?.burnAddress || burnAddress;
  const displayAmounts = currentStatus?.amounts || null;

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="text-center space-y-4 pb-6">
        <div className="flex justify-center">
          <div className="rounded-full bg-green-100 p-3 dark:bg-green-900/20">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-500" />
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-green-600 dark:text-green-500">
            Redemption Initiated!
          </h1>
          <p className="text-base text-muted-foreground mt-2">
            Send your sGHS tokens to the burn address below to complete your redemption
          </p>
        </div>
        {/* Redemption ID */}
        <div className="bg-muted/50 p-4 rounded-lg border space-y-1 inline-block">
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
      </div>

      {/* Three Column Layout - Full Page Width */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Burn Address & Instructions */}
        <div className="lg:col-span-1">
          <Card className="border-none shadow-lg h-full">
            <CardHeader>
              <CardTitle className="text-lg">Burn Address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">Network: {displayBurnAddress.chainName || "Unknown"}</p>
                  <Badge variant="destructive">{displayBurnAddress.network || displayBurnAddress.chainId}</Badge>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <code className="font-mono text-sm font-semibold flex-1 break-all">
                    {displayBurnAddress.address}
                  </code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => copyToClipboard(displayBurnAddress.address)}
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

              <Separator />

              {/* Amount to Send */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground">Amount to Send</h4>
                <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
                  <p className="text-xl font-semibold tabular-nums text-center">
                    {amountToSend.displayAmount}
                  </p>
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    Send exactly this amount
                  </p>
                </div>
              </div>

              <Separator />

              {/* Instructions */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground">Instructions</h4>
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
              {/* <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-1">
                    {warnings.map((warning: string, index: number) => (
                      <p key={index} className="text-sm">{warning}</p>
                    ))}
                  </div>
                </AlertDescription>
              </Alert> */}
            </CardContent>
          </Card>
        </div>

        {/* Column 2: Receiving Account & Details */}
        <div className="lg:col-span-1">
          <Card className="border-none shadow-lg h-full">
            <CardHeader>
              <CardTitle className="text-lg">You Will Receive</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-2xl font-semibold tabular-nums text-primary text-center mb-2">
                  {displayAmounts 
                    ? formatCurrency(displayAmounts.fiatAmount, { currency: displayAmounts.currency })
                    : youWillReceive.displayAmount}
                </p>
                <div className="text-center space-y-1">
                  <p className="text-sm font-medium">
                    {currentStatus?.fiatAccount?.accountName || youWillReceive.account.accountName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {currentStatus?.fiatAccount?.provider || youWillReceive.account.provider}
                  </p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {currentStatus?.fiatAccount?.accountNumber || youWillReceive.account.accountNumber}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Fees */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground">Fees</h4>
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Processing Fee</span>
                      <span className="font-medium">
                        {displayAmounts
                          ? formatCurrency(displayAmounts.processingFee, { currency: displayAmounts.currency })
                          : formatCurrency(fees.processingFee, { currency: youWillReceive.currency })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Gas Fee</span>
                      <span className="font-medium">{fees.gasFee}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Transaction Details */}
              {currentStatus?.transactions && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">Transaction Details</h4>
                  <div className="space-y-2 text-sm">
                    {currentStatus.transactions.userTxHash && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Your Transaction</span>
                        <code className="text-xs font-mono">
                          {currentStatus.transactions.userTxHash.slice(0, 8)}...
                        </code>
                      </div>
                    )}
                    {currentStatus.transactions.burnTxHash && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Burn Transaction</span>
                        <code className="text-xs font-mono">
                          {currentStatus.transactions.burnTxHash.slice(0, 8)}...
                        </code>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Expiry */}
              {expiresAt && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-sm">
                    Expires: {new Date(expiresAt).toLocaleString()}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Column 3: Status & Timeline */}
        <div className="lg:col-span-1">
          <Card className="border-none shadow-lg h-full">
            <CardHeader>
              <CardTitle className="text-lg">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isStatusLoading && !currentStatus ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : currentStatus ? (
                <>
                  {/* Status Badge */}
                  <div className="flex items-center justify-between">
                    <Badge 
                      variant={
                        currentStatus.status === "COMPLETED" ? "default" :
                        currentStatus.status === "FAILED" ? "destructive" :
                        "secondary"
                      }
                      className="text-sm"
                    >
                      {currentStatus.status.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-2xl">{currentStatus.statusDetails.icon}</span>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{currentStatus.statusDetails.progress}%</span>
                    </div>
                    <Progress value={currentStatus.statusDetails.progress} />
                  </div>

                  {/* Status Message */}
                  <Alert>
                    <Clock className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      {currentStatus.statusDetails.message}
                    </AlertDescription>
                  </Alert>

                  {/* Next Action */}
                  {currentStatus.nextAction && (
                    <div className="p-3 rounded-lg bg-muted/50 border">
                      <p className="text-xs text-muted-foreground mb-1">Next Action</p>
                      <p className="text-sm font-medium">{currentStatus.nextAction}</p>
                    </div>
                  )}

                  <Separator />

                  {/* Timeline */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-muted-foreground">Timeline</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Initiated</span>
                        <span>{new Date(currentStatus.timeline.initiated).toLocaleString()}</span>
                      </div>
                      {currentStatus.timeline.userConfirmed && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Confirmed</span>
                          <span>{new Date(currentStatus.timeline.userConfirmed).toLocaleString()}</span>
                        </div>
                      )}
                      {currentStatus.timeline.tokensReceived && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Tokens Received</span>
                          <span>{new Date(currentStatus.timeline.tokensReceived).toLocaleString()}</span>
                        </div>
                      )}
                      {currentStatus.timeline.burned && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Burned</span>
                          <span>{new Date(currentStatus.timeline.burned).toLocaleString()}</span>
                        </div>
                      )}
                      {currentStatus.timeline.completed && (
                        <div className="flex items-center justify-between text-green-600">
                          <span className="font-medium">Completed</span>
                          <span>{new Date(currentStatus.timeline.completed).toLocaleString()}</span>
                        </div>
                      )}
                      {currentStatus.timeline.failed && (
                        <div className="flex items-center justify-between text-destructive">
                          <span className="font-medium">Failed</span>
                          <span>{new Date(currentStatus.timeline.failed).toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Wallet Info */}
                  {currentStatus.wallet && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted-foreground">From Wallet</h4>
                        <div className="p-3 rounded-lg bg-muted/30 border">
                          <p className="text-sm font-medium">{currentStatus.wallet.label}</p>
                          <p className="text-xs font-mono text-muted-foreground break-all">
                            {currentStatus.wallet.address}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">Status will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Next Steps - Spans all columns */}
      <div className="col-span-1 lg:col-span-3">
        <Card className="border-none shadow-lg">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground text-center">
                What would you like to do next?
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto">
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
      </div>
    </div>
  );
}
