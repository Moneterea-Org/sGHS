"use client";

import { useState } from "react";
import { XCircle, Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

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
import { useRejectDeposit } from "@/hooks/use-pending-deposits";
import { PendingDeposit } from "@/types/pending-deposits";
import { rejectDepositSchema } from "./schema";

interface RejectDepositDialogProps {
  deposit: PendingDeposit;
  children: React.ReactNode;
}

export function RejectDepositDialog({
  deposit,
  children,
}: RejectDepositDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useRejectDeposit();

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
    const validationResult = rejectDepositSchema.safeParse({ reason: reason.trim() });
    if (!validationResult.success) {
      const fieldError = validationResult.error.errors[0];
      setError(fieldError.message);
      return;
    }

    try {
      await mutateAsync({
        id: deposit.id,
        dto: { reason: reason.trim() },
      });
      setOpen(false);
      setReason("");
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to reject deposit. Please try again.";
      setError(errorMessage);
    }
  };

  const amount = parseFloat(deposit.amount);

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Reject Deposit
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to reject this deposit? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-muted p-3 space-y-1">
            <div className="text-sm font-medium">Deposit Details:</div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                • <strong>Reference:</strong> <span className="font-mono">{deposit.reference}</span>
              </li>
              <li>
                • <strong>User:</strong> {deposit.user.firstName} {deposit.user.lastName}
              </li>
              <li>
                • <strong>Amount:</strong> {deposit.currency}{" "}
                {amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </li>
              <li>
                • <strong>Payment Method:</strong>{" "}
                {deposit.metadata.paymentMethod === "BANK" ? "Bank Transfer" : "Mobile Money"}
              </li>
              <li>
                • <strong>Provider:</strong> {deposit.metadata.paymentAccountProvider}
              </li>
            </ul>
          </div>

          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3">
            <div className="text-sm font-medium text-destructive">
              Warning: Rejecting this deposit will:
            </div>
            <ul className="text-sm text-destructive/80 mt-1 space-y-1 list-disc list-inside">
              <li>Mark the transaction as rejected</li>
              <li>Notify the user about the rejection</li>
              <li>Prevent the user's account from being credited</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reject-reason">
              Rejection Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reject-reason"
              placeholder="Please provide a reason for rejecting this deposit (minimum 5 characters)"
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
            {isPending ? "Rejecting..." : "Reject Deposit"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

