"use client";

import { useState } from "react";
import Link from "next/link";
import { EllipsisVertical, ExternalLink, Info } from "lucide-react";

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
import type { PendingOrBurnedRedemption } from "./pending-redemptions-page-client";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function PendingRedemptionActionsCell({ redemption }: { redemption: PendingOrBurnedRedemption }) {
  const confirmRedemption = useConfirmPendingRedemption(redemption.id);
  const rejectRedemption = useRejectPendingRedemption(redemption.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [confirmNotes, setConfirmNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");

  const isMutating = confirmRedemption.isPending || rejectRedemption.isPending;
  const status = redemption.status?.toLowerCase()?.trim();
  const isBurned = status === "burned";
  // Allow Confirm/Reject for pending burn: backend uses SGHS_RECEIVED for "pending" list, and PENDING/FAILED
  const canTakeAction =
    !isBurned &&
    (status === "sghs_received" || status === "pending" || status === "failed");
  const disableActions = isMutating || !canTakeAction;

  return (
    <div className="flex items-center gap-2">
      {!isBurned && (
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
          <div
            className="flex gap-3 rounded-lg border-2 border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200"
            role="status"
            aria-live="polite"
          >
            <Info className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-semibold">Next step required</p>
              <p>
                After confirming this redemption, go to the{" "}
                <Link
                  href="/platform/withdrawals/payout"
                  className="inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:no-underline"
                >
                  Payouts
                  <ExternalLink className="size-3.5" />
                </Link>{" "}
                page to finalize the transaction and complete the payout.
              </p>
            </div>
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
      )}

      {!isBurned && (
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
      )}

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
