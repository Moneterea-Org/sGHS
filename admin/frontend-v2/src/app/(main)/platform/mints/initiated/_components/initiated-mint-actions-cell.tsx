"use client";

import { useState, useMemo } from "react";
import { EllipsisVertical, CheckCircle, XCircle, Archive } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import type { InitiatedMint } from "@/lib/api/mints";
import { useApproveMint, useArchiveMint } from "@/hooks/use-mints";
import { formatCurrency } from "@/lib/utils";

import { InitiatedMintDetailsDialog } from "./initiated-mint-details-dialog";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function InitiatedMintActionsCell({ mint }: { mint: InitiatedMint }) {
  const approveMint = useApproveMint();
  const archiveMint = useArchiveMint(mint.id);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [approveNotes, setApproveNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");

  const idempotencyKeys = useMemo(
    () => ({
      approve: `mint-approve-${mint.id}-${uuidv4()}`,
      reject: `mint-reject-${mint.id}-${uuidv4()}`,
    }),
    [mint.id]
  );

  const isMutating = approveMint.isPending || archiveMint.isPending;

  return (
    <div className="flex items-center gap-2">
      <AlertDialog
        open={approveOpen}
        onOpenChange={(open) => {
          setApproveOpen(open);
          if (!open) setApproveNotes("");
        }}
      >
        <Button size="sm" onClick={() => setApproveOpen(true)} disabled={isMutating}>
          <CheckCircle className="mr-1.5 size-3.5" />
          Approve
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve mint</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm deposit and mint {formatSghs(mint.cryptoAmount)} sGHS for{" "}
              {formatCurrency(mint.fiatAmount, { currency: mint.currency })}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-md border bg-muted/40 p-3 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">User</span>
              <span className="font-medium">{mint.user?.name ?? "Unknown"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">sGHS</span>
              <span className="font-medium">{formatSghs(mint.cryptoAmount)} sGHS</span>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor={`approve-notes-${mint.id}`} className="text-sm font-medium">
              Notes (optional)
            </label>
            <Textarea
              id={`approve-notes-${mint.id}`}
              value={approveNotes}
              onChange={(e) => setApproveNotes(e.target.value)}
              placeholder="Verification notes..."
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMutating}
                onClick={(e) => {
                e.preventDefault();
                approveMint.mutate(
                  {
                    mintId: mint.id,
                    idempotencyKey: idempotencyKeys.approve,
                    notes: approveNotes || undefined,
                  },
                  { onSuccess: () => setApproveOpen(false) }
                );
              }}
            >
              {approveMint.isPending ? "Approving..." : "Approve"}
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
        <Button size="sm" variant="destructive" onClick={() => setRejectOpen(true)} disabled={isMutating}>
          <XCircle className="mr-1.5 size-3.5" />
          Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject mint</AlertDialogTitle>
            <AlertDialogDescription>
              Reject this mint request. The user&apos;s deposit will remain in their account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor={`reject-notes-${mint.id}`} className="text-sm font-medium">
              Rejection notes (optional)
            </label>
            <Textarea
              id={`reject-notes-${mint.id}`}
              value={rejectNotes}
              onChange={(e) => setRejectNotes(e.target.value)}
              placeholder="Reason for rejection..."
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={isMutating}
              onClick={(e) => {
                e.preventDefault();
                approveMint.mutate(
                  {
                    mintId: mint.id,
                    idempotencyKey: idempotencyKeys.reject,
                    notes: rejectNotes || undefined,
                  },
                  { onSuccess: () => setRejectOpen(false) }
                );
              }}
            >
              {approveMint.isPending ? "Rejecting..." : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive mint</AlertDialogTitle>
            <AlertDialogDescription>
              Move this mint request to archive. You can restore it later if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMutating}
              onClick={(e) => {
                e.preventDefault();
                archiveMint.mutate(undefined, { onSuccess: () => setArchiveOpen(false) });
              }}
            >
              {archiveMint.isPending ? "Archiving..." : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <InitiatedMintDetailsDialog mint={mint}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </InitiatedMintDetailsDialog>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-orange-600 focus:text-orange-600"
            onSelect={(e) => {
              e.preventDefault();
              setArchiveOpen(true);
            }}
          >
            <Archive className="mr-2 size-4" />
            Archive
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
