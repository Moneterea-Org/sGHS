"use client";

import { useState } from "react";
import { EllipsisVertical, CheckCircle, XCircle } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import type { PendingWithdrawal } from "@/lib/api/withdrawals";
import { useApproveWithdrawal } from "@/hooks/use-withdrawals";
import { formatCurrency } from "@/lib/utils";
import { PendingWithdrawalDetailsDialog } from "./pending-withdrawal-details-dialog";

export function PendingWithdrawalActionsCell({ withdrawal }: { withdrawal: PendingWithdrawal }) {
  const approveWithdrawal = useApproveWithdrawal(withdrawal.id);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveNotes, setApproveNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");

  return (
    <div className="flex items-center gap-2">
      <AlertDialog open={approveOpen} onOpenChange={(o) => { setApproveOpen(o); if (!o) setApproveNotes(""); }}>
        <Button size="sm" onClick={() => setApproveOpen(true)} disabled={approveWithdrawal.isPending}>
          <CheckCircle className="mr-1.5 size-3.5" />Approve
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve withdrawal</AlertDialogTitle>
            <AlertDialogDescription>
              Approve {formatCurrency(withdrawal.amount, { currency: withdrawal.currency })} for {withdrawal.user?.name ?? "user"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={"approve-notes-" + withdrawal.id} className="text-sm font-medium">Notes (optional)</label>
            <Textarea id={"approve-notes-" + withdrawal.id} value={approveNotes} onChange={(e) => setApproveNotes(e.target.value)} placeholder="Notes..." rows={3} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={approveWithdrawal.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={approveWithdrawal.isPending} onClick={(e) => { e.preventDefault(); approveWithdrawal.mutate({ approved: true, notes: approveNotes || undefined }, { onSuccess: () => setApproveOpen(false) }); }}>
              {approveWithdrawal.isPending ? "Approving..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={rejectOpen} onOpenChange={(o) => { setRejectOpen(o); if (!o) setRejectNotes(""); }}>
        <Button size="sm" variant="destructive" onClick={() => setRejectOpen(true)} disabled={approveWithdrawal.isPending}>
          <XCircle className="mr-1.5 size-3.5" />Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject withdrawal</AlertDialogTitle>
            <AlertDialogDescription>Reject this withdrawal request.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={"reject-notes-" + withdrawal.id} className="text-sm font-medium">Rejection notes (optional)</label>
            <Textarea id={"reject-notes-" + withdrawal.id} value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} placeholder="Reason..." rows={3} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={approveWithdrawal.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" disabled={approveWithdrawal.isPending} onClick={(e) => { e.preventDefault(); approveWithdrawal.mutate({ approved: false, notes: rejectNotes || undefined }, { onSuccess: () => setRejectOpen(false) }); }}>
              {approveWithdrawal.isPending ? "Rejecting..." : "Reject"}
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
          <PendingWithdrawalDetailsDialog withdrawal={withdrawal}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </PendingWithdrawalDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
