"use client";

import { useMemo, useState } from "react";

import { EllipsisVertical } from "lucide-react";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { useApproveMint } from "@/hooks/use-mints";
import type { PendingMint } from "@/lib/api/mints";
import { formatCurrency } from "@/lib/utils";

import { PendingMintDetailsDialog } from "./pending-mint-details-dialog";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function PendingMintActionsCell({ mint }: { mint: PendingMint }) {
  const approveMint = useApproveMint();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [confirmNotes, setConfirmNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");

  // Generate stable idempotency keys for this mint (one per action)
  // These remain constant for retries but change when componet remounts
  const idempotencyKeys = useMemo(
    () => ({
      approve: `mint-approve-${mint.id}-${uuidv4()}`,
      reject: `mint-reject-${mint.id}-${uuidv4()}`,
    }),
    [mint.id],
  );

  const isMutating = approveMint.isPending;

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
          Confirm mint
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm mint</AlertDialogTitle>
            <AlertDialogDescription>
              Mint {formatSghs(mint.cryptoAmount)} sGHS for{" "}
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
            <label htmlFor={`confirm-notes-${mint.id}`} className="text-sm font-medium">
              Notes (optional)
            </label>
            <Textarea
              id={`confirm-notes-${mint.id}`}
              value={confirmNotes}
              onChange={(e) => setConfirmNotes(e.target.value)}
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
                    notes: confirmNotes.trim() || undefined,
                  },
                  { onSuccess: () => setConfirmOpen(false) },
                );
              }}
            >
              {approveMint.isPending ? "Confirming..." : "Confirm"}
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
          Reject
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject mint</AlertDialogTitle>
            <AlertDialogDescription>
              Reject this mint. The user&apos;s deposit will be handled per policy.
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
                    notes: rejectNotes.trim() || undefined,
                  },
                  { onSuccess: () => setRejectOpen(false) },
                );
              }}
            >
              {approveMint.isPending ? "Rejecting..." : "Reject"}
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
        <DropdownMenuContent align="end" className="w-40">
          <PendingMintDetailsDialog mint={mint}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </PendingMintDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
