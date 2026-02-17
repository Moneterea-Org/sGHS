"use client";

import { useState } from "react";
import { CheckCircle, Loader2, AlertTriangle } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useApproveDeposit } from "@/hooks/use-pending-deposits";
import { PendingDeposit } from "@/types/pending-deposits";
import { approveDepositSchema } from "./schema";

interface ApproveDepositDialogProps {
  deposit: PendingDeposit;
  children: React.ReactNode;
}

export function ApproveDepositDialog({
  deposit,
  children,
}: ApproveDepositDialogProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [actualAmount, setActualAmount] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useApproveDeposit();

  const handleOpenChange = (newOpen: boolean) => {
    if (isPending) return;
    setOpen(newOpen);
    if (!newOpen) {
      setNotes("");
      setActualAmount("");
      setError(null);
    }
  };

  const handleApprove = async () => {
    if (isPending) return;

    setError(null);

    // Build DTO
    const dto: { actualAmount?: number; notes?: string } = {};
    if (notes.trim()) {
      dto.notes = notes.trim();
    }
    if (actualAmount.trim()) {
      const parsedAmount = parseFloat(actualAmount.trim());
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        setError("Actual amount must be a positive number");
        return;
      }
      dto.actualAmount = parsedAmount;
    }

    // Validate if any fields provided
    if (Object.keys(dto).length > 0) {
      const validationResult = approveDepositSchema.safeParse(dto);
      if (!validationResult.success) {
        setError("Invalid input. Please check your values.");
        return;
      }
    }

    try {
      await mutateAsync({
        id: deposit.id,
        dto: Object.keys(dto).length > 0 ? dto : undefined,
      });
      setOpen(false);
      setNotes("");
      setActualAmount("");
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to approve deposit. Please try again.";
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
            <CheckCircle className="h-5 w-5 text-green-600" />
            Approve Deposit
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to approve this deposit? This action will credit the user's account.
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

          <div className="rounded-md border border-green-500/20 bg-green-500/10 p-3">
            <div className="text-sm font-medium text-green-700 dark:text-green-400">
              Approving this deposit will:
            </div>
            <ul className="text-sm text-green-600 dark:text-green-300 mt-1 space-y-1 list-disc list-inside">
              <li>Credit the user's account with {deposit.currency}{" "}
                {amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</li>
              <li>Mark the transaction as completed</li>
              <li>Update the user's balance</li>
            </ul>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="approve-notes">Memo (Optional)</Label>
              <Textarea
                id="approve-notes"
                placeholder="Add notes about this approval (optional)"
                className="w-full"
                rows={3}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>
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
              handleApprove();
            }}
            disabled={isPending}
            className="bg-green-600 text-white hover:bg-green-700"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="mr-2 h-4 w-4" />
            )}
            {isPending ? "Approving..." : "Approve Deposit"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

