"use client";

import { useMemo, useState } from "react";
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
import type { FailedRedemption } from "@/lib/api/redemptions";
import { useConfirmFailedRedemption, useRefundFailedRedemption } from "@/hooks/use-failed-redemptions";
import { formatCurrency } from "@/lib/utils";

import { FailedRedemptionDetailsDialog } from "./failed-redemption-details-dialog";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function FailedRedemptionActionsCell({ redemption }: { redemption: FailedRedemption }) {
  const confirmRedemption = useConfirmFailedRedemption(redemption.id);
  const refundRedemption = useRefundFailedRedemption(redemption.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [confirmNotes, setConfirmNotes] = useState("");

  const isMutating = confirmRedemption.isPending || refundRedemption.isPending;
  const tokensRefunded = useMemo(() => {
    const metadata = redemption.metadata ?? {};
    return Boolean((metadata as Record<string, unknown>).tokensRefunded);
  }, [redemption.metadata]);

  return (
    <div className="flex items-center gap-2">
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setConfirmNotes("");
        }}
      >
        <Button size="sm" onClick={() => setConfirmOpen(true)} disabled={isMutating}>
          Retry burn
        </Button>
        <AlertDialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <AlertDialogHeader className="flex-shrink-0">
            <AlertDialogTitle className="text-base">Retry burn</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              Confirm the user sent sGHS and retry burning {formatSghs(redemption.cryptoAmount)} sGHS.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0 space-y-2.5 px-1">
            {redemption.failureReason && (
              <div className="rounded border border-rose-500/20 bg-rose-500/10 p-2 text-xs">
                <div className="font-medium text-rose-700 dark:text-rose-200">Last failure</div>
                <div className="text-rose-700/80 dark:text-rose-200/80 mt-0.5 break-all">{redemption.failureReason}</div>
              </div>
            )}
            <div className="rounded border bg-muted/40 p-2 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">User</span>
                <span className="font-medium">{redemption.user?.name ?? "Unknown"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Fiat Amount</span>
                <span className="font-medium">
                  {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor={`retry-notes-${redemption.id}`} className="text-xs font-medium">
                Notes (optional)
              </label>
              <Textarea
                id={`retry-notes-${redemption.id}`}
                value={confirmNotes}
                onChange={(event) => setConfirmNotes(event.target.value)}
                placeholder="Add verification notes..."
                rows={2}
                className="text-xs resize-none"
              />
            </div>
          </div>
          <AlertDialogFooter className="flex-shrink-0 mt-2">
            <AlertDialogCancel disabled={isMutating} className="text-sm h-9">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMutating}
              className="text-sm h-9"
              onClick={(event) => {
                event.preventDefault();
                confirmRedemption.mutate(confirmNotes, {
                  onSuccess: () => {
                    setConfirmNotes("");
                    setConfirmOpen(false);
                  },
                });
              }}
            >
              {confirmRedemption.isPending ? "Retrying..." : "Retry burn"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={refundOpen} onOpenChange={setRefundOpen}>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setRefundOpen(true)}
          disabled={isMutating || tokensRefunded}
        >
          {tokensRefunded ? "Refunded" : "Refund"}
        </Button>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">Refund tokens</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              Refund {formatSghs(redemption.cryptoAmount)} sGHS back to the user balance.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating} className="text-sm h-9">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90 text-sm h-9"
              disabled={isMutating}
              onClick={(event) => {
                event.preventDefault();
                refundRedemption.mutate(undefined, { onSuccess: () => setRefundOpen(false) });
              }}
            >
              {refundRedemption.isPending ? "Refunding..." : "Refund"}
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
          <FailedRedemptionDetailsDialog redemption={redemption}>
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>View details</DropdownMenuItem>
          </FailedRedemptionDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}