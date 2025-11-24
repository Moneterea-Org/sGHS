"use client";

import { useState } from "react";

import { AlertTriangle, Trash2, Loader2 } from "lucide-react";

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
import { useDeletePaymentAccount } from "@/hooks/use-payment-accounts";
import { PaymentAccount } from "@/types/payment-accounts";

interface DeletePaymentAccountDialogProps {
  account: PaymentAccount;
  children: React.ReactNode;
}

export function DeletePaymentAccountDialog({
  account,
  children,
}: DeletePaymentAccountDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useDeletePaymentAccount();

  const handleOpenChange = (newOpen: boolean) => {
    // Prevent closing while operation is in progress
    if (isPending) return;
    setOpen(newOpen);
    // Reset error when closing
    if (!newOpen) {
      setError(null);
    }
  };

  const handleDelete = async () => {
    if (isPending) return;

    setError(null);
    try {
      await mutateAsync(account.id);
      // Only close on success
      setOpen(false);
    } catch (err: any) {
      // Show error in dialog
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete fiat account. Please try again.";
      setError(errorMessage);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Delete Fiat Account
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete the fiat account{" "}
            <strong>&ldquo;{account.accountName}&rdquo;</strong>?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-muted p-3 space-y-1">
            <div className="text-sm font-medium">Account Details:</div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                • <strong>Type:</strong>{" "}
                {account.type === "BANK_TRANSFER" ? "Bank Transfer" : "Mobile Money"}
              </li>
              <li>
                • <strong>Provider:</strong> {account.provider}
              </li>
              <li>
                • <strong>Account Name:</strong> {account.accountName}
              </li>
              <li>
                • <strong>Account Number:</strong> {account.accountNumber}
              </li>
              <li>
                • <strong>Currency:</strong> {account.currency}
              </li>
              <li>
                • <strong>Status:</strong>{" "}
                {account.isActive ? "Active" : "Inactive"}
              </li>
            </ul>
          </div>

          <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3">
            <div className="text-sm font-medium text-destructive">
              Warning: This action cannot be undone.
            </div>
            <div className="text-sm text-destructive/80 mt-1">
              All data associated with this fiat account will be permanently
              deleted. This may affect ongoing transactions.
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
              handleDelete();
            }}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            {isPending ? "Deleting..." : "Delete Fiat Account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

