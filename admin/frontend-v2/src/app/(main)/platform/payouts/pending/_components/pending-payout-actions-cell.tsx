"use client";

import { useState } from "react";
import { EllipsisVertical, CheckCircle, XCircle, Banknote } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { PendingPayout } from "@/lib/api/payouts";
import { useApprovePayout, useMarkPayoutPaid } from "@/hooks/use-payouts";
import { formatCurrency } from "@/lib/utils";
import { PendingPayoutDetailsDialog } from "./pending-payout-details-dialog";

export function PendingPayoutActionsCell({ payout }: { payout: PendingPayout }) {
  const approvePayout = useApprovePayout(payout.id);
  const markPaid = useMarkPayoutPaid(payout.id);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [approveNotes, setApproveNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");
  const [payoutRef, setPayoutRef] = useState("");
  const isMutating = approvePayout.isPending || markPaid.isPending;

  return (
    <div className="flex items-center gap-2">
      <AlertDialog open={approveOpen} onOpenChange={(o) => { setApproveOpen(o); if (!o) setApproveNotes(""); }}>
        <Button size="sm" onClick={() => setApproveOpen(true)} disabled={isMutating}>
          <CheckCircle className="mr-1.5 size-3.5" />Approve
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve payout</AlertDialogTitle>
            <AlertDialogDescription>
              Approve payout of {formatCurrency(payout.amount, { currency: payout.currency })} to {payout.user?.name ?? "user"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={`approve-notes-${payout.id}`} className="text-sm font-medium">Notes (optional)</label>
            <Textarea id={`approve-notes-${payout.id}`} value={approveNotes} onChange={(e) => setApproveNotes(e.target.value)} placeholder="Notes..." rows={3} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isMutating} onClick={(e) => { e.preventDefault(); approvePayout.mutate({ approved: true, notes: approveNotes || undefined }, { onSuccess: () => setApproveOpen(false) }); }}>
              {approvePayout.isPending ? "Approving..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectOpen} onOpenChange={(o) => { setRejectOpen(o); if (!o) setRejectNotes(""); }}>
        <Button size="sm" variant="destructive" onClick={() => setRejectOpen(true)} disabled={isMutating}>
          <XCircle className="mr-1.5 size-3.5" />Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject payout</AlertDialogTitle>
            <AlertDialogDescription>Reject this payout request.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={`reject-notes-${payout.id}`} className="text-sm font-medium">Rejection notes (optional)</label>
            <Textarea id={`reject-notes-${payout.id}`} value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} placeholder="Reason..." rows={3} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" disabled={isMutating} onClick={(e) => { e.preventDefault(); approvePayout.mutate({ approved: false, notes: rejectNotes || undefined }, { onSuccess: () => setRejectOpen(false) }); }}>
              {approvePayout.isPending ? "Rejecting..." : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={markPaidOpen} onOpenChange={(o) => { setMarkPaidOpen(o); if (!o) setPayoutRef(""); }}>
        <Button size="sm" variant="secondary" onClick={() => setMarkPaidOpen(true)} disabled={isMutating}>
          <Banknote className="mr-1.5 size-3.5" />Mark paid
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark as paid</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm that {formatCurrency(payout.amount, { currency: payout.currency })} has been sent to the recipient.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={`payout-ref-${payout.id}`} className="text-sm font-medium">Payout reference (optional)</label>
            <Input id={`payout-ref-${payout.id}`} value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} placeholder="Bank reference or transaction ID" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isMutating} onClick={(e) => { e.preventDefault(); markPaid.mutate({ payoutReference: payoutRef || undefined }, { onSuccess: () => setMarkPaidOpen(false) }); }}>
              {markPaid.isPending ? "Saving..." : "Mark paid"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical /><span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <PendingPayoutDetailsDialog payout={payout}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </PendingPayoutDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
