"use client";

import { useState } from "react";
import { CheckCircle, EllipsisVertical, PauseCircle, Trash2 } from "lucide-react";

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
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PaymentAccount } from "@/lib/api/payment-accounts";
import { useDeletePaymentAccount, useTogglePaymentAccountStatus } from "@/hooks/use-payment-account-actions";

export function PaymentAccountActionsCell({ account }: { account: PaymentAccount }) {
  const toggleStatus = useTogglePaymentAccountStatus();
  const deleteAccount = useDeletePaymentAccount();
  const [activateConfirmOpen, setActivateConfirmOpen] = useState(false);
  const [deactivateConfirmOpen, setDeactivateConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isActive = account.isActive;
  const isPending = toggleStatus.isPending || deleteAccount.isPending;

  return (
    <div className="flex justify-end">
      <AlertDialog open={activateConfirmOpen} onOpenChange={setActivateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activate payment account</AlertDialogTitle>
            <AlertDialogDescription>
              This will enable the payment account and make it available for accepting deposits. Users will be able to
              send funds to this account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                toggleStatus.mutate(account.id, {
                  onSuccess: () => setActivateConfirmOpen(false),
                });
              }}
            >
              {isPending ? "Activating..." : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deactivateConfirmOpen} onOpenChange={setDeactivateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate payment account</AlertDialogTitle>
            <AlertDialogDescription>
              This will temporarily disable the payment account. Users will no longer be able to send deposits to this
              account until it is reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                toggleStatus.mutate(account.id, {
                  onSuccess: () => setDeactivateConfirmOpen(false),
                });
              }}
            >
              {isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex size-8 text-muted-foreground data-[state=open]:bg-muted"
              size="icon"
            >
              <EllipsisVertical />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem
              disabled={isPending}
              onClick={() => (isActive ? setDeactivateConfirmOpen(true) : setActivateConfirmOpen(true))}
            >
              {isActive ? (
                <>
                  <PauseCircle className="mr-2 size-4" />
                  Deactivate
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 size-4" />
                  Activate
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <AlertDialogTrigger asChild>
              <DropdownMenuItem disabled={isPending} variant="destructive">
                <Trash2 className="mr-2 size-4" />
                Delete
              </DropdownMenuItem>
            </AlertDialogTrigger>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete payment account</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the payment account <strong>{account.provider}</strong> (
              {account.accountNumber}). This action cannot be undone and users will no longer be able to send deposits
              to this account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteAccount.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteAccount.isPending}
              onClick={(event) => {
                event.preventDefault();
                deleteAccount.mutate(account.id, {
                  onSuccess: () => setDeleteConfirmOpen(false),
                });
              }}
            >
              {deleteAccount.isPending ? "Deleting..." : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

