"use client";

import { useState } from "react";
import { Loader2, Send, AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import api from "@/lib/axios";

interface VerifyTransactionDialogProps {
  redemptionId: string;
  chainId: string;
  children: React.ReactNode;
}

interface VerifyResponse {
  success: boolean;
  message: string;
  redemptionId: string;
  txHash: string;
  status: string;
}

export function VerifyTransactionDialog({
  redemptionId,
  chainId,
  children,
}: VerifyTransactionDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [txHash, setTxHash] = useState("");
  const queryClient = useQueryClient();

  const verifyMutation = useMutation({
    mutationFn: async (hash: string): Promise<VerifyResponse> => {
      const { data } = await api.post(
        `/transactions/redeem/redemptions/${redemptionId}/verify-transaction`,
        { txHash: hash }
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success("Transaction hash submitted!", {
        description: data.message,
      });
      // Invalidate redemption queries to refresh status
      queryClient.invalidateQueries({ queryKey: ["redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["redemption-status", redemptionId] });

      // Close dialog after short delay
      setTimeout(() => {
        setIsOpen(false);
        setTxHash("");
      }, 2000);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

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

  const getBlockExplorerUrl = (hash: string, chain: string) => {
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
    return explorers[chain] || `https://etherscan.io/tx/${hash}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Verify Your Transaction</DialogTitle>
          <DialogDescription>
            If your redemption is stuck, you can manually provide your transaction hash
            to speed up verification.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          {/* Info Alert */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <div className="space-y-2">
                <p className="font-medium">When to use this:</p>
                <ul className="list-disc list-inside space-y-1 text-xs ml-2">
                  <li>Your redemption status is stuck at &quot;AWAITING_SGHS&quot;</li>
                  <li>You&apos;ve already sent sGHS to the burn wallet</li>
                  <li>The automatic detection is taking too long (especially on BSC)</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>

          {/* Transaction Hash Input */}
          <div className="space-y-2">
            <Label htmlFor="txHash">Transaction Hash</Label>
            <Input
              id="txHash"
              placeholder="0x..."
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              disabled={verifyMutation.isPending}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Paste your transaction hash from your wallet or block explorer. It should start
              with 0x and be 66 characters long.
            </p>
            {txHash && txHash.match(/^0x[a-fA-F0-9]{64}$/) && (
              <a
                href={getBlockExplorerUrl(txHash, chainId)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline flex items-center gap-1"
              >
                View on Block Explorer
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* Success Message */}
          {verifyMutation.isSuccess && (
            <Alert className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-sm text-green-800 dark:text-green-200">
                <strong>Success!</strong> Your transaction hash has been submitted. The system
                will verify it shortly and update your redemption status.
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={verifyMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={verifyMutation.isPending || !txHash.trim()}>
              {verifyMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit Transaction Hash
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
