"use client";

import { useState } from "react";

import { AlertTriangle, Power, Loader2 } from "lucide-react";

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
import { useTogglePaymentAccountStatus } from "@/hooks/use-payment-accounts";
import { PaymentAccount } from "@/types/payment-accounts";

interface ToggleStatusDialogProps {
  account: PaymentAccount;
  children: React.ReactNode;
}

export function ToggleStatusDialog({
  account,
  children,
}: ToggleStatusDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useTogglePaymentAccountStatus(account.id);
  const isActivating = !account.isActive;

  const handleOpenChange = (newOpen: boolean) => {
    // Prevent closing while operation is in progress
    if (isPending) return;
    setOpen(newOpen);
    // Reset error when closing
    if (!newOpen) {
      setError(null);
    }
  };

  const handleToggle = async () => {
    if (isPending) return;

    setError(null);
    try {
      await mutateAsync(!account.isActive);
      // Only close on success
      setOpen(false);
    } catch (err: any) {
      // Show error in dialog
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        `Failed to ${isActivating ? "activate" : "deactivate"} fiat account. Please try again.`;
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
            {isActivating ? "Activate" : "Deactivate"} Payment Account
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to {isActivating ? "activate" : "deactivate"} the fiat account{" "}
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
                • <strong>Current Status:</strong>{" "}
                {account.isActive ? "Active" : "Inactive"}
              </li>
            </ul>
          </div>

          {isActivating ? (
            <div className="rounded-md border border-green-500/20 bg-green-500/10 p-3">
              <div className="text-sm font-medium text-green-700 dark:text-green-400">
                Activating this account will make it available for transactions.
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3">
              <div className="text-sm font-medium text-destructive">
                Warning: Deactivating this account will prevent it from being used in new transactions.
              </div>
              <div className="text-sm text-destructive/80 mt-1">
                Existing transactions will not be affected, but users will not be able to select this account for new payments.
              </div>
            </div>
          )}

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
              handleToggle();
            }}
            disabled={isPending}
            className={
              isActivating
                ? "bg-green-600 text-white hover:bg-green-700"
                : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            }
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Power className="mr-2 h-4 w-4" />
            )}
            {isPending
              ? isActivating
                ? "Activating..."
                : "Deactivating..."
              : isActivating
                ? "Activate Account"
                : "Deactivate Account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

