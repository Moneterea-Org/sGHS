"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, CheckCircle2, XCircle, AlertCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { pendingRedemptionsService } from "@/services/pending-redemptions.service";
import { PendingRedemption, CheckTransactionResponse } from "@/types/pending-redemptions";
import { pendingRedemptionsQueryKeys } from "@/hooks/use-pending-redemptions";
import { initiatedRedemptionsQueryKeys } from "@/hooks/use-initiated-redemptions";

interface CheckTransactionDialogProps {
  redemption: PendingRedemption;
  children: React.ReactNode;
}

export function CheckTransactionDialog({
  redemption,
  children,
}: CheckTransactionDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [txHash, setTxHash] = React.useState("");
  const [result, setResult] = React.useState<CheckTransactionResponse | null>(null);
  const queryClient = useQueryClient();

  const checkMutation = useMutation({
    mutationFn: (hash?: string) =>
      pendingRedemptionsService.checkTransaction(redemption.id, hash),
    onSuccess: (data) => {
      setResult(data);
      if (data.found) {
        toast.success("Transaction found on-chain!");
        // Invalidate queries to refresh the redemption list (both pending and initiated)
        queryClient.invalidateQueries({
          queryKey: pendingRedemptionsQueryKeys.lists(),
        });
        queryClient.invalidateQueries({
          queryKey: initiatedRedemptionsQueryKeys.lists(),
        });
        queryClient.invalidateQueries({
          queryKey: pendingRedemptionsQueryKeys.detail(redemption.id),
        });
        // Close dialog after a short delay if transaction was found
        setTimeout(() => {
          setIsOpen(false);
          setResult(null);
          setTxHash("");
        }, 2000);
      } else {
        toast.info("Transaction not found. It may still be pending confirmation.");
      }
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to check transaction"
      );
      setResult({
        found: false,
        error: error?.response?.data?.message || error?.message || "Unknown error",
      });
    },
  });

  const handleCheck = () => {
    setResult(null);
    checkMutation.mutate(txHash || undefined);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setResult(null);
      setTxHash("");
    }
  };

  const getBlockExplorerUrl = (hash: string, chainId: string) => {
    // Common block explorers by chain ID
    const explorers: Record<string, string> = {
      "1": `https://etherscan.io/tx/${hash}`, // Ethereum Mainnet
      "11155111": `https://sepolia.etherscan.io/tx/${hash}`, // Sepolia
      "8453": `https://basescan.org/tx/${hash}`, // Base Mainnet
      "84532": `https://sepolia.basescan.org/tx/${hash}`, // Base Sepolia
      "56": `https://bscscan.com/tx/${hash}`, // BSC Mainnet
      "97": `https://testnet.bscscan.com/tx/${hash}`, // BSC Testnet
      "137": `https://polygonscan.com/tx/${hash}`, // Polygon
      "80001": `https://mumbai.polygonscan.com/tx/${hash}`, // Mumbai
      "42161": `https://arbiscan.io/tx/${hash}`, // Arbitrum
      "421614": `https://sepolia.arbiscan.io/tx/${hash}`, // Arbitrum Sepolia
      "10": `https://optimistic.etherscan.io/tx/${hash}`, // Optimism
      "11155420": `https://sepolia-optimism.etherscan.io/tx/${hash}`, // Optimism Sepolia
    };
    return explorers[chainId] || `https://etherscan.io/tx/${hash}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Check Transaction Status</DialogTitle>
          <DialogDescription>
            Manually check if the user has sent sGHS to the burn wallet. You can
            optionally provide a transaction hash to verify a specific transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Redemption Info */}
          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Redemption ID</span>
              <span className="text-sm font-mono">{redemption.id.slice(0, 8)}...</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Expected Amount</span>
              <span className="text-sm font-semibold">
                {parseFloat(redemption.cryptoAmount).toLocaleString("en-GH", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                sGHS
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">From Wallet</span>
              <span className="text-sm font-mono">
                {((redemption.wallet || (redemption as any).fromWallet)?.address || 'N/A').slice(0, 8)}...
                {((redemption.wallet || (redemption as any).fromWallet)?.address || 'N/A').slice(-6)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Chain ID</span>
              <Badge variant="outline">{redemption.chainId}</Badge>
            </div>
          </div>

          {/* Transaction Hash Input (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="txHash">
              Transaction Hash (Optional)
            </Label>
            <Input
              id="txHash"
              placeholder="0x..."
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              disabled={checkMutation.isPending}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty to search for any matching transaction, or enter a specific
              transaction hash to verify.
            </p>
          </div>

          {/* Results */}
          {result && (
            <Alert
              variant={result.found ? "default" : "destructive"}
              className={
                result.found
                  ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950"
                  : ""
              }
            >
              {result.found ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertDescription>
                <div className="space-y-2">
                  <div className="font-semibold">
                    {result.found
                      ? "✅ Transaction Found!"
                      : "❌ Transaction Not Found"}
                  </div>
                  {result.found && result.txHash && (
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center justify-between">
                        <span>Transaction Hash:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">
                            {result.txHash.slice(0, 10)}...{result.txHash.slice(-8)}
                          </span>
                          <a
                            href={getBlockExplorerUrl(result.txHash, redemption.chainId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      {result.blockNumber && (
                        <div className="flex items-center justify-between">
                          <span>Block Number:</span>
                          <span className="font-mono text-xs">{result.blockNumber}</span>
                        </div>
                      )}
                      {result.matches === false && result.details && (
                        <div className="mt-2 rounded border p-2 bg-yellow-50 dark:bg-yellow-950">
                          <div className="text-xs space-y-1">
                            <div>
                              <strong>Warning:</strong> Transaction found but doesn&apos;t match
                              expected details
                            </div>
                            {result.error && (
                              <div className="mt-1 p-2 bg-red-50 dark:bg-red-950 rounded text-xs">
                                <strong>Error:</strong> {result.error}
                              </div>
                            )}
                            <div className="mt-2">
                              <div><strong>Amount:</strong> Expected {result.details.expectedAmount.toFixed(2)} sGHS, Found {result.details.amount.toFixed(2)} sGHS</div>
                              {result.details.amountDiff > 0 && (
                                <div>Difference: {result.details.amountDiff.toFixed(2)} sGHS</div>
                              )}
                            </div>
                            <div className="mt-2">
                              <div><strong>From Address:</strong> <span className="font-mono text-xs">{result.details.from}</span></div>
                              <div className="text-xs text-muted-foreground">Expected: <span className="font-mono">{((redemption.wallet || (redemption as any).fromWallet)?.address || 'N/A').toLowerCase()}</span></div>
                            </div>
                            <div className="mt-1">
                              <div><strong>To Address:</strong> <span className="font-mono text-xs">{result.details.to}</span></div>
                            </div>
                            {result.details.from === result.details.to && (
                              <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-950 rounded text-xs">
                                <strong>⚠️ Warning:</strong> From and To addresses are the same! This is unusual and may indicate an issue with the transaction.
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {result.error && (
                    <div className="text-sm text-muted-foreground mt-2">
                      <strong>Error:</strong> {result.error}
                    </div>
                  )}
                  {!result.found && !result.error && (
                    <div className="text-sm">
                      The transaction has not been detected yet. It may still be pending
                      confirmation or the user may not have sent the tokens yet.
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {checkMutation.isPending && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">
                Checking blockchain...
              </span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={checkMutation.isPending}
          >
            Close
          </Button>
          <Button
            onClick={handleCheck}
            disabled={checkMutation.isPending}
          >
            {checkMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Check Transaction
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

