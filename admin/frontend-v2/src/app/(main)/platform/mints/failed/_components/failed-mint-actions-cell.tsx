"use client";

import { useMemo, useState } from "react";

import { EllipsisVertical, RotateCcw } from "lucide-react";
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
import { useRetryMint } from "@/hooks/use-mints";
import type { FailedMint } from "@/lib/api/mints";
import { formatCurrency } from "@/lib/utils";

import { FailedMintDetailsDialog } from "./failed-mint-details-dialog";

const formatSghs = (v: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);

export function FailedMintActionsCell({ mint }: { mint: FailedMint }) {
  const retryMint = useRetryMint(mint.id);
  const [retryOpen, setRetryOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const retryIdempotencyKey = useMemo(() => `mint-retry-${mint.id}-${uuidv4()}`, [mint.id]);

  return (
    <div className="flex items-center gap-2">
      <AlertDialog
        open={retryOpen}
        onOpenChange={(o) => {
          setRetryOpen(o);
          if (!o) setNotes("");
        }}
      >
        <Button size="sm" onClick={() => setRetryOpen(true)} disabled={retryMint.isPending}>
          <RotateCcw className="mr-1.5 size-3.5" />
          Retry
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry mint</AlertDialogTitle>
            <AlertDialogDescription>
              Retry minting {formatSghs(mint.cryptoAmount)} sGHS for{" "}
              {formatCurrency(mint.fiatAmount, { currency: mint.currency })}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {mint.failureReason && (
            <div className="rounded border border-rose-500/20 bg-rose-500/10 p-2 text-xs">
              <div className="font-medium text-rose-700 dark:text-rose-200">Last failure</div>
              <div className="mt-0.5 break-all text-rose-700/80 dark:text-rose-200/80">{mint.failureReason}</div>
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor={`retry-notes-${mint.id}`} className="text-sm font-medium">
              Notes (optional)
            </label>
            <Textarea
              id={`retry-notes-${mint.id}`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes..."
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={retryMint.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={retryMint.isPending}
              onClick={(e) => {
                e.preventDefault();
                retryMint.mutate(
                  {
                    idempotencyKey: retryIdempotencyKey,
                    notes: notes.trim() || undefined,
                  },
                  { onSuccess: () => setRetryOpen(false) },
                );
              }}
            >
              {retryMint.isPending ? "Retrying..." : "Retry"}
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
          <FailedMintDetailsDialog mint={mint}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </FailedMintDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
