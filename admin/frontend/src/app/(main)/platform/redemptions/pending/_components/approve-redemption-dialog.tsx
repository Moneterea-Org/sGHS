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
import { useConfirmRedemption } from "@/hooks/use-pending-redemptions";
import { PendingRedemption } from "@/types/pending-redemptions";
import { confirmRedemptionSchema } from "./schema";

interface ConfirmRedemptionDialogProps {
  redemption: PendingRedemption;
  children: React.ReactNode;
}

export function ConfirmRedemptionDialog({
  redemption,
  children,
}: ConfirmRedemptionDialogProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useConfirmRedemption();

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

    // Validate if notes provided
    if (dto.notes) {
      const validationResult = confirmRedemptionSchema.safeParse(dto);
      if (!validationResult.success) {
        setError("Invalid input. Please check your values.");
        return;
      }
    }

    try {
      const response = await mutateAsync({
        id: redemption.id,
        dto,
      });
      setOpen(false);
      setNotes("");
      
      // Show success message with burn transaction details
      if (response.burnTxHash) {
        // The toast is already shown in the hook, but we can add more info here if needed
      }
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

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Confirm Redemption & Burn sGHS
          </AlertDialogTitle>
          <AlertDialogDescription>
            Confirm that you have verified the sGHS in the burn wallet. This will burn the tokens and prepare for fiat payout.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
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
              <li>
                • <strong>Provider:</strong> {redemption.fiatAccount.provider}
              </li>
              <li>
                • <strong>User TX Hash:</strong>{" "}
                <span className="font-mono text-xs">{redemption.userTxHash.slice(0, 16)}...</span>
              </li>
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
              placeholder="Add notes about the verification (e.g., 'Verified sGHS received in burn wallet')"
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
