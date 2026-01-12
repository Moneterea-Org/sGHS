"use client";

import { useState } from "react";
import { CheckCircle, Loader2, AlertTriangle } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useConfirmFailedRedemption } from "@/hooks/use-failed-redemptions";
import { FailedRedemption } from "@/services/failed-redemptions.service";

interface ConfirmFailedRedemptionDialogProps {
  redemption: FailedRedemption;
  children: React.ReactNode;
}

export function ConfirmFailedRedemptionDialog({
  redemption,
  children,
}: ConfirmFailedRedemptionDialogProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useConfirmFailedRedemption();

  const handleOpenChange = (newOpen: boolean) => {
    if (isPending) return;
    setOpen(newOpen);
    if (!newOpen) {
      setNotes("");
      setError(null);
    }
  };

  const handleConfirm = async () => {
    if (isPending) return;

    setError(null);

    // Build DTO
    const dto: { confirmed: boolean; notes?: string } = {
      confirmed: true,
    };
    if (notes.trim()) {
      dto.notes = notes.trim();
    }

    try {
      const response = await mutateAsync({
        id: redemption.id,
        dto,
      });
      setOpen(false);
      setNotes("");
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to confirm redemption. Please try again.";
      setError(errorMessage);
    }
  };

  const cryptoAmount = parseFloat(redemption.cryptoAmount);
  const fiatAmount = parseFloat(redemption.fiatAmount);
  const metadata = redemption.metadata || {};

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Retry Failed Redemption & Burn sGHS
          </AlertDialogTitle>
          <AlertDialogDescription>
            This redemption previously failed. Confirm that the user has actually sent the sGHS tokens and retry the burn process. This will burn the tokens and prepare for fiat payout.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 space-y-1">
            <div className="text-sm font-medium text-destructive">Previous Failure:</div>
            <p className="text-sm text-muted-foreground">
              {redemption.failureReason || "Unknown error"}
            </p>
            {redemption.failedAt && (
              <p className="text-xs text-muted-foreground">
                Failed at: {new Date(redemption.failedAt).toLocaleString()}
              </p>
            )}
          </div>

          <div className="rounded-md bg-muted p-3 space-y-1">
            <div className="text-sm font-medium">Redemption Details:</div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                • <strong>User:</strong> {redemption.user.firstName} {redemption.user.lastName}
              </li>
              <li>
                • <strong>sGHS Amount:</strong>{" "}
                {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
              </li>
              <li>
                • <strong>Fiat Amount:</strong> {redemption.fiatCurrency}{" "}
                {fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </li>
              <li>
                • <strong>Exchange Rate:</strong> {redemption.exchangeRate}
              </li>
              <li>
                • <strong>Processing Fee:</strong> {redemption.fiatCurrency} {parseFloat(redemption.processingFee).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </li>
              <li>
                • <strong>Redeem Method:</strong>{" "}
                {redemption.redeemMethod === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
              </li>
              {redemption.fiatAccount && (
                <li>
                  • <strong>Provider:</strong> {redemption.fiatAccount.provider}
                </li>
              )}
              {redemption.userTxHash && (
                <li>
                  • <strong>User TX Hash:</strong>{" "}
                  <span className="font-mono text-xs">{redemption.userTxHash.slice(0, 16)}...</span>
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-md border border-yellow-500/20 bg-yellow-500/10 p-3">
            <div className="text-sm font-medium text-yellow-700 dark:text-yellow-400">
              Important - Verify Before Confirming:
            </div>
            <ul className="text-sm text-yellow-600 dark:text-yellow-300 mt-1 space-y-1 list-disc list-inside">
              <li>Verify that the user actually sent the sGHS tokens</li>
              <li>Check the transaction hash on the blockchain explorer</li>
              <li>Confirm the amount matches: {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS</li>
              <li>Only proceed if you're certain the tokens were sent</li>
            </ul>
          </div>

          <div className="rounded-md border border-green-500/20 bg-green-500/10 p-3">
            <div className="text-sm font-medium text-green-700 dark:text-green-400">
              Confirming this redemption will:
            </div>
            <ul className="text-sm text-green-600 dark:text-green-300 mt-1 space-y-1 list-disc list-inside">
              <li>Burn {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS from the burn wallet</li>
              <li>Generate a burn transaction hash</li>
              <li>Mark the redemption as ready for fiat payout</li>
              <li>Prepare payout details for {redemption.fiatCurrency} {fiatAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-notes">Verification Notes (Optional)</Label>
            <Textarea
              id="confirm-notes"
              placeholder="Add notes about the verification (e.g., 'Verified transaction hash 0x... on blockchain explorer')"
              className="w-full"
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            disabled={isPending}
            className="bg-green-600 text-white hover:bg-green-700"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="mr-2 h-4 w-4" />
            )}
            {isPending ? "Confirming..." : "Confirm & Burn sGHS"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
