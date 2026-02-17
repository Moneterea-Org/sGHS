"use client";

import { useState } from "react";
import { XCircle, Loader2, AlertTriangle } from "lucide-react";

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
import { useRejectRedemption } from "@/hooks/use-pending-redemptions";
import { PendingRedemption } from "@/types/pending-redemptions";
import { rejectRedemptionSchema } from "./schema";

interface RejectRedemptionDialogProps {
  redemption: PendingRedemption;
  children: React.ReactNode;
}

export function RejectRedemptionDialog({
  redemption,
  children,
}: RejectRedemptionDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useRejectRedemption();

  const handleOpenChange = (newOpen: boolean) => {
    if (isPending) return;
    setOpen(newOpen);
    if (!newOpen) {
      setReason("");
      setError(null);
    }
  };

  const handleReject = async () => {
    if (isPending) return;

    setError(null);

    // Validate reason
    const validationResult = rejectRedemptionSchema.safeParse({ reason: reason.trim() });
    if (!validationResult.success) {
      const fieldError = validationResult.error.errors[0];
      setError(fieldError.message);
      return;
    }

    try {
      await mutateAsync({
        id: redemption.id,
        dto: { reason: reason.trim() },
      });
      setOpen(false);
      setReason("");
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to reject redemption. Please try again.";
      setError(errorMessage);
    }
  };

  const cryptoAmount = parseFloat(redemption.cryptoAmount);
  const fiatAmount = parseFloat(redemption.fiatAmount);

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Reject Redemption
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to reject this redemption? This action cannot be undone.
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
                • <strong>Redeem Method:</strong>{" "}
                {redemption.redeemMethod === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
              </li>
              <li>
                • <strong>Provider:</strong> {redemption.fiatAccount.provider}
              </li>
            </ul>
          </div>

          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3">
            <div className="text-sm font-medium text-destructive">
              Warning: Rejecting this redemption will:
            </div>
            <ul className="text-sm text-destructive/80 mt-1 space-y-1 list-disc list-inside">
              <li>Mark the transaction as rejected</li>
              <li>Notify the user about the rejection</li>
              <li>Prevent the fiat payout from being processed</li>
              <li>The sGHS will remain in the user's wallet</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reject-reason">
              Rejection Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reject-reason"
              placeholder="Please provide a reason for rejecting this redemption (minimum 5 characters)"
              className="w-full"
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              required
            />
            <p className="text-xs text-muted-foreground">
              {reason.length}/5 minimum characters
            </p>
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
              handleReject();
            }}
            disabled={isPending || reason.trim().length < 5}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <XCircle className="mr-2 h-4 w-4" />
            )}
            {isPending ? "Rejecting..." : "Reject Redemption"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
