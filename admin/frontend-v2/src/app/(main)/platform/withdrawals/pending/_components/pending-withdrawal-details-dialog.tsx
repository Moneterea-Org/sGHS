"use client";

import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { PendingWithdrawal } from "@/lib/api/withdrawals";
import { formatCurrency } from "@/lib/utils";

interface PendingWithdrawalDetailsDialogProps {
  withdrawal: PendingWithdrawal;
  children: React.ReactNode;
}

function formatDate(v?: string | null) {
  if (!v) return "-";
  try {
    return format(new Date(v), "MMM d, yyyy");
  } catch {
    return "-";
  }
}

export function PendingWithdrawalDetailsDialog({ withdrawal, children }: PendingWithdrawalDetailsDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Withdrawal details</DialogTitle>
          <DialogDescription>Review pending withdrawal.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 pr-2 grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">References</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Withdrawal ID</dt><dd className="font-medium font-mono break-all">{withdrawal.id}</dd></div>
                <div><dt className="text-muted-foreground">Transaction ID</dt><dd className="font-medium font-mono break-all">{withdrawal.transactionId ?? "-"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">Withdrawal</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Status</dt><dd><Badge variant="outline">{withdrawal.status ?? "PENDING"}</Badge></dd></div>
                <div><dt className="text-muted-foreground">Amount</dt><dd className="font-medium">{formatCurrency(withdrawal.amount, { currency: withdrawal.currency })}</dd></div>
                <div><dt className="text-muted-foreground">Created</dt><dd className="font-medium">{formatDate(withdrawal.createdAt)}</dd></div>
              </dl>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">User</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{withdrawal.user?.name ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium break-all">{withdrawal.user?.email ?? "-"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">To wallet</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Address</dt><dd className="font-mono text-xs break-all">{withdrawal.toWallet?.address ?? "-"}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
