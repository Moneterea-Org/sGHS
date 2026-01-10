"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle, ArrowRight, History, Coins, Loader2, Copy, Send, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import { useRedemptionStatus } from "@/hooks/use-redeem";
import api from "@/lib/axios";

interface RedeemSuccessClientProps {
  redeemId: string;
}

export function RedeemSuccessClient({ redeemId }: RedeemSuccessClientProps) {
  const [confirmData, setConfirmData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [txHash, setTxHash] = useState("");
  const [showVerifySection, setShowVerifySection] = useState(false);
  const queryClient = useQueryClient();

  // Poll for status updates
  const { data: statusData, isLoading: isStatusLoading } = useRedemptionStatus(redeemId, !!redeemId);

  // Verify transaction mutation
  const verifyMutation = useMutation({
    mutationFn: async (hash: string) => {
      const { data } = await api.post(
        `/transactions/redeem/redemptions/${redeemId}/verify-transaction`,
        { txHash: hash }
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success("Transaction hash submitted!", {
        description: "The system will verify it shortly and update your status.",
      });
      setTxHash("");
      setShowVerifySection(false);
      // Invalidate to refresh status
      queryClient.invalidateQueries({ queryKey: ["redemption-status", redeemId] });
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to verify transaction";
      toast.error("Verification failed", {
        description: errorMessage,
      });
    },
  });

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

  const handleVerifySubmit = () => {
    if (!txHash.trim()) {
      toast.error("Please enter a transaction hash");
      return;
    }

    if (!txHash.match(/^0x[a-fA-F0-9]{64}$/)) {
      toast.error("Invalid transaction hash format", {
        description: "Must be 64 hex characters starting with 0x",
      });
      return;
    }

    verifyMutation.mutate(txHash);
  };

  const getBlockExplorerUrl = (hash: string, chainId: string) => {
    const explorers: Record<string, string> = {
      "1": `https://etherscan.io/tx/${hash}`,
      "11155111": `https://sepolia.etherscan.io/tx/${hash}`,
      "8453": `https://basescan.org/tx/${hash}`,
      "84532": `https://sepolia.basescan.org/tx/${hash}`,
      "56": `https://bscscan.com/tx/${hash}`,
      "97": `https://testnet.bscscan.com/tx/${hash}`,
      "137": `https://polygonscan.com/tx/${hash}`,
      "80001": `https://mumbai.polygonscan.com/tx/${hash}`,
      "42161": `https://arbiscan.io/tx/${hash}`,
      "421614": `https://sepolia.arbiscan.io/tx/${hash}`,
      "10": `https://optimistic.etherscan.io/tx/${hash}`,
      "11155420": `https://sepolia-optimism.etherscan.io/tx/${hash}`,
    };
    return explorers[chainId] || `https://etherscan.io/tx/${hash}`;
  };

  if (isLoading || !confirmData) {
    return (
      <Card className="w-full max-w-2xl mx-auto border-none shadow-lg">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Loading redemption details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { burnAddress, amountToSend, youWillReceive } = confirmData;
  const currentStatus = statusData || null;
  const displayAmounts = currentStatus?.amounts || null;

  // Show verify section only when status is AWAITING_SGHS
  const isAwaitingSghs = currentStatus?.status === "AWAITING_SGHS" || !currentStatus;

  return (
    <div className="w-full max-w-lg mx-auto space-y-1">
      {/* Success Header */}
      <div className="text-center space-y-1">
        <div>
          <h1 className="text-2xl font-bold text-green-600 dark:text-green-500">
            Redemption Initiated!
          </h1>
          <p className="text-base text-muted-foreground mt-1">
            Your redemption is being processed. Monitor the status below.
          </p>
        </div>
      </div>

      {/* Main Card */}
      <Card className="border-none shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Redemption Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Status */}
          {currentStatus && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge 
                variant={
                  currentStatus.status === "COMPLETED" ? "default" :
                  currentStatus.status === "FAILED" ? "destructive" :
                  "secondary"
                }
                className="text-xs"
              >
                {currentStatus.status.replace(/_/g, " ")}
              </Badge>
            </div>
          )}

          <Separator />

          {/* Amount Sent */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground">Amount Sent</p>
            <div className="p-2.5 rounded-lg bg-muted/50 border">
              <p className="text-2xl font-semibold tabular-nums text-center">
                {amountToSend.displayAmount}
              </p>
            </div>
          </div>

          <Separator />

          {/* Amount to Receive */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground">You Will Receive</p>
            <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-2xl font-semibold tabular-nums text-primary text-center mb-1.5">
                {displayAmounts 
                  ? formatCurrency(displayAmounts.fiatAmount, { currency: displayAmounts.currency })
                  : youWillReceive.displayAmount}
              </p>
              <div className="text-center space-y-0.5">
                <p className="text-sm font-medium">
                  {currentStatus?.fiatAccount?.accountName || youWillReceive.account.accountName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currentStatus?.fiatAccount?.provider || youWillReceive.account.provider}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Burn Address */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground">Burn Address</p>
            <div className="p-2.5 rounded-lg bg-destructive/5 border border-destructive/20">
              <div className="flex items-center gap-2">
                <code className="font-mono text-sm flex-1 break-all">
                  {burnAddress.address}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => copyToClipboard(burnAddress.address)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Network: {burnAddress.chainName || burnAddress.network || burnAddress.chainId}
              </p>
            </div>
          </div>

          {/* Status Message */}
          {currentStatus?.statusDetails?.message && (
            <>
              <Separator />
              <Alert className="py-1.5">
                <AlertDescription className="text-sm">
                  {currentStatus.statusDetails.message.includes("Monitoring blockchain") ? (
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                      </span>
                      {currentStatus.statusDetails.message}
                    </div>
                  ) : (
                    currentStatus.statusDetails.message
                  )}
                </AlertDescription>
              </Alert>
            </>
          )}

          {/* Manual Verification Section - Only show when AWAITING_SGHS */}
          {isAwaitingSghs && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Already sent sGHS?</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowVerifySection(!showVerifySection)}
                  >
                    {showVerifySection ? "Hide" : "Verify Transaction"}
                  </Button>
                </div>

                {showVerifySection && (
                  <div className="space-y-3 p-3 rounded-lg bg-muted/50 border">
                    <Alert>
                      <AlertDescription className="text-xs">
                        <p className="font-medium mb-1">Speed up verification!</p>
                        <p>
                          If you&apos;ve already sent sGHS to the burn wallet, paste your transaction
                          hash below to verify it immediately instead of waiting for automatic detection.
                        </p>
                      </AlertDescription>
                    </Alert>

                    <div className="space-y-2">
                      <Label htmlFor="txHash" className="text-sm">
                        Transaction Hash
                      </Label>
                      <Input
                        id="txHash"
                        placeholder="0x..."
                        value={txHash}
                        onChange={(e) => setTxHash(e.target.value)}
                        disabled={verifyMutation.isPending}
                        className="font-mono text-xs"
                      />
                      {txHash && txHash.match(/^0x[a-fA-F0-9]{64}$/) && burnAddress?.chainId && (
                        <a
                          href={getBlockExplorerUrl(txHash, burnAddress.chainId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                          View on Block Explorer
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <Button
                      onClick={handleVerifySubmit}
                      disabled={verifyMutation.isPending || !txHash.trim()}
                      className="w-full"
                      size="sm"
                    >
                      {verifyMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-3.5 w-3.5" />
                          Submit Transaction Hash
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2 pt-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link href="/platform/redeem">
                <Coins className="mr-2 h-3.5 w-3.5" />
                Redeem More
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link href="/platform/stats/redemption-history">
                <History className="mr-2 h-3.5 w-3.5" />
                View History
              </Link>
            </Button>
          </div>
          <Button variant="link" size="sm" asChild className="text-muted-foreground h-auto py-1">
            <Link href="/platform/dashboard">
              Return to Dashboard <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
