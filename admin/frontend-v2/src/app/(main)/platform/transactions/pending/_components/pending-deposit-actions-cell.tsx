"use client";

import { useState } from "react";
import { EllipsisVertical } from "lucide-react";
import { format } from "date-fns";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PendingDeposit } from "@/lib/api/fiat-transactions";
import { useConfirmPendingDeposit, useRejectPendingDeposit } from "@/hooks/use-pending-deposit-actions";
import { formatCurrency } from "@/lib/utils";

const formatDate = (value?: string) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

export function PendingDepositActionsCell({ deposit }: { deposit: PendingDeposit }) {
  const confirmDeposit = useConfirmPendingDeposit(deposit.id);
  const rejectDeposit = useRejectPendingDeposit(deposit.id);
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isPending = deposit.status?.toLowerCase() === "pending";
  const isMutating = confirmDeposit.isPending || rejectDeposit.isPending;
  const disableActions = !isPending || isMutating;
  const metadataEntries = Object.entries(deposit.metadata ?? {});

  return (
    <div className="flex items-center gap-2">
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Deposit details</DialogTitle>
            <DialogDescription>Review the transaction information before taking action.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Deposit</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">ID</dt>
                    <dd className="text-right font-medium">{deposit.id}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Amount</dt>
                    <dd className="text-right font-medium">
                      {formatCurrency(deposit.amount, { currency: deposit.currency })}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="text-right font-medium">{deposit.status}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="text-right font-medium">{formatDate(deposit.createdAt)}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Payment</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Method</dt>
                    <dd className="text-right font-medium">
                      {deposit.paymentMethod?.replace(/_/g, " ") ?? "-"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Reference</dt>
                    <dd className="text-right font-medium">{deposit.paymentReference ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">User</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="text-right font-medium">{deposit.user?.name ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="text-right font-medium">{deposit.user?.email ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Phone</dt>
                    <dd className="text-right font-medium">{deposit.user?.phone ?? "-"}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Fiat account</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="text-right font-medium">{deposit.fiatAccount?.provider ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Account name</dt>
                    <dd className="text-right font-medium">{deposit.fiatAccount?.accountName ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Account number</dt>
                    <dd className="text-right font-medium">{deposit.fiatAccount?.accountNumber ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Type</dt>
                    <dd className="text-right font-medium">{deposit.fiatAccount?.type ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
          {metadataEntries.length > 0 && (
            <div className="mt-2 rounded-lg border bg-muted/30 p-4 text-sm">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Metadata</p>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {metadataEntries.map(([key, value]) => (
                  <div key={key} className="flex flex-col">
                    <dt className="text-xs text-muted-foreground">{key}</dt>
                    <dd className="font-medium">
                      {typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={approveConfirmOpen} onOpenChange={setApproveConfirmOpen}>
        <Button size="sm" disabled={disableActions} type="button" onClick={() => setApproveConfirmOpen(true)}>
          Approve
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve deposit</AlertDialogTitle>
            <AlertDialogDescription>
              This will confirm the deposit and mark it as approved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMutating}
              onClick={(event) => {
                event.preventDefault();
                confirmDeposit.mutate(undefined, { onSuccess: () => setApproveConfirmOpen(false) });
              }}
            >
              {confirmDeposit.isPending ? "Approving..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectConfirmOpen} onOpenChange={setRejectConfirmOpen}>
        <Button
          size="sm"
          variant="destructive"
          disabled={disableActions}
          type="button"
          onClick={() => setRejectConfirmOpen(true)}
        >
          Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject deposit</AlertDialogTitle>
            <AlertDialogDescription>
              This will reject the deposit. Make sure the transaction should not be accepted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={isMutating}
              onClick={(event) => {
                event.preventDefault();
                rejectDeposit.mutate(undefined, { onSuccess: () => setRejectConfirmOpen(false) });
              }}
            >
              {rejectDeposit.isPending ? "Rejecting..." : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setDetailsOpen(true);
            }}
          >
            View details
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
