"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { initiatedRedemptionsQueryKeys } from "@/hooks/use-initiated-redemptions";
import type { CheckRedemptionTransactionResponse, InitiatedRedemption } from "@/lib/api/redemptions";
import { redemptionsApi } from "@/lib/api/redemptions";
import { ErrorHandler } from "@/lib/errors/handler";

interface CheckTransactionDialogProps {
  redemption: InitiatedRedemption;
  children: React.ReactNode;
}

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function CheckTransactionDialog({ redemption, children }: CheckTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [result, setResult] = useState<CheckRedemptionTransactionResponse | null>(null);
  const queryClient = useQueryClient();

  const checkMutation = useMutation({
    mutationFn: (hash?: string) => redemptionsApi.checkRedemptionTransaction(redemption.id, hash),
    onSuccess: (data) => {
      setResult(data);
      if (data.found) {
        toast.success("Transaction found on-chain");
        queryClient.invalidateQueries({ queryKey: initiatedRedemptionsQueryKeys.all });
      } else {
        toast.info("Transaction not found yet");
      }
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Check failed", { description: ErrorHandler.getUserMessage(apiError) });
      setResult({ found: false, error: ErrorHandler.getUserMessage(apiError) });
    },
  });

  const handleCheck = () => {
    setResult(null);
    checkMutation.mutate(txHash || undefined);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setResult(null);
      setTxHash("");
    }
  };

  const getBlockExplorerUrl = (hash: string) => {
    const chainId = redemption.chainId ?? "";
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

    return explorers[chainId] ?? `https://etherscan.io/tx/${hash}`;
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Check transaction status</DialogTitle>
          <DialogDescription>
            Verify if the user has sent sGHS to the burn wallet. Provide a transaction hash to check a specific
            transfer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Redemption ID</span>
              <span className="font-mono">{redemption.id.slice(0, 8)}...</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Expected Amount</span>
              <span className="font-medium">{formatSghs(redemption.cryptoAmount)} sGHS</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">From Wallet</span>
              <span className="font-mono">
                {redemption.fromWallet?.address
                  ? `${redemption.fromWallet.address.slice(0, 8)}...${redemption.fromWallet.address.slice(-6)}`
                  : "N/A"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Chain ID</span>
              <Badge variant="outline">{redemption.chainId ?? "-"}</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`txhash-${redemption.id}`}>Transaction Hash (optional)</Label>
            <Input
              id={`txhash-${redemption.id}`}
              placeholder="0x..."
              value={txHash}
              onChange={(event) => setTxHash(event.target.value)}
              disabled={checkMutation.isPending}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty to search for any matching transaction.
            </p>
          </div>

          {result && (
            <Alert
              variant={result.found ? "default" : "destructive"}
              className={result.found ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950" : ""}
            >
              {result.found ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription>
                <div className="space-y-2">
                  <div className="font-semibold">
                    {result.found ? "Transaction found" : "Transaction not found"}
                  </div>
                  {result.error && <div className="text-xs text-muted-foreground">{result.error}</div>}
                  {result.found && result.txHash && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono">{result.txHash.slice(0, 10)}...{result.txHash.slice(-8)}</span>
                      <a
                        href={getBlockExplorerUrl(result.txHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={checkMutation.isPending}>
            Close
          </Button>
          <Button onClick={handleCheck} disabled={checkMutation.isPending}>
            {checkMutation.isPending ? "Checking..." : "Check transaction"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
