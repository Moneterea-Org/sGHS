"use client";

import { useState } from "react";
import { EllipsisVertical } from "lucide-react";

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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import type { PendingRedemption } from "@/lib/api/redemptions";
import { useConfirmPendingRedemption, useRejectPendingRedemption } from "@/hooks/use-pending-redemptions";
import { formatCurrency } from "@/lib/utils";

import { PendingRedemptionDetailsDialog } from "./pending-redemption-details-dialog";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function PendingRedemptionActionsCell({ redemption }: { redemption: PendingRedemption }) {
  const confirmRedemption = useConfirmPendingRedemption(redemption.id);
  const rejectRedemption = useRejectPendingRedemption(redemption.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [confirmNotes, setConfirmNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");

  const isMutating = confirmRedemption.isPending || rejectRedemption.isPending;
  const status = redemption.status?.toLowerCase()?.trim();
  // Allow actions on PENDING (ready to confirm) or FAILED (retry after fixing issue)
  const canTakeAction = status === "pending" || status === "failed";
  const disableActions = isMutating || !canTakeAction;

  return (
    <div className="flex items-center gap-2">
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setConfirmNotes("");
        }}
      >
        <Button size="sm" onClick={() => setConfirmOpen(true)} disabled={disableActions}>
          Confirm
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm redemption</AlertDialogTitle>
            <AlertDialogDescription>
              This burns sGHS and prepares the payout for {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-md border bg-muted/40 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">User</span>
              <span className="font-medium">{redemption.user?.name ?? "Unknown"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">sGHS Amount</span>
              <span className="font-medium">{formatSghs(redemption.cryptoAmount)} sGHS</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Fiat Amount</span>
              <span className="font-medium">
                {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor={`confirm-notes-${redemption.id}`} className="text-sm font-medium">
              Notes (optional)
            </label>
            <Textarea
              id={`confirm-notes-${redemption.id}`}
              value={confirmNotes}
              onChange={(event) => setConfirmNotes(event.target.value)}
              placeholder="Add verification notes..."
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMutating}
              onClick={(event) => {
                event.preventDefault();
                confirmRedemption.mutate(confirmNotes, { onSuccess: () => setConfirmOpen(false) });
              }}
            >
              {confirmRedemption.isPending ? "Confirming..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open);
          if (!open) setRejectNotes("");
        }}
      >
        <Button size="sm" variant="destructive" onClick={() => setRejectOpen(true)} disabled={disableActions}>
          Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject redemption</AlertDialogTitle>
            <AlertDialogDescription>
              This rejects the redemption and returns the sGHS to the user balance.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={`reject-notes-${redemption.id}`} className="text-sm font-medium">
              Rejection notes (optional)
            </label>
            <Textarea
              id={`reject-notes-${redemption.id}`}
              value={rejectNotes}
              onChange={(event) => setRejectNotes(event.target.value)}
              placeholder="Add a reason for rejection..."
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={isMutating}
              onClick={(event) => {
                event.preventDefault();
                rejectRedemption.mutate(rejectNotes, { onSuccess: () => setRejectOpen(false) });
              }}
            >
              {rejectRedemption.isPending ? "Rejecting..." : "Reject"}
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
          <PendingRedemptionDetailsDialog redemption={redemption}>
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>View details</DropdownMenuItem>
          </PendingRedemptionDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
