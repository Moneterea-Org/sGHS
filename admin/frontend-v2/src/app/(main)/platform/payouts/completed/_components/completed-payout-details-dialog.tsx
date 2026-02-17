"use client";

import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { CompletedPayout } from "@/lib/api/payouts";
import { formatCurrency } from "@/lib/utils";

interface CompletedPayoutDetailsDialogProps { payout: CompletedPayout; children: React.ReactNode; }

const formatDate = (v?: string | null) => v ? (() => { try { return format(new Date(v), "MMM d, yyyy"); } catch { return "-"; } })() : "-";

export function CompletedPayoutDetailsDialog({ payout, children }: CompletedPayoutDetailsDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Completed payout details</DialogTitle>
          <DialogDescription>Payout completed.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 pr-2 grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">References</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Payout ID</dt><dd className="font-medium font-mono break-all">{payout.id}</dd></div>
                <div><dt className="text-muted-foreground">Redemption ID</dt><dd className="font-medium font-mono break-all">{payout.redemptionId ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Transaction ID</dt><dd className="font-medium font-mono break-all">{payout.transactionId ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Reference</dt><dd className="font-medium font-mono break-all">{payout.reference ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Payout reference</dt><dd className="font-medium font-mono break-all">{payout.payoutReference ?? "-"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">Payout</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Status</dt><dd><Badge variant="outline">COMPLETED</Badge></dd></div>
                <div><dt className="text-muted-foreground">Amount</dt><dd className="font-medium">{formatCurrency(payout.amount, { currency: payout.currency })}</dd></div>
                <div><dt className="text-muted-foreground">Paid at</dt><dd className="font-medium">{formatDate(payout.paidAt ?? payout.processedAt)}</dd></div>
              </dl>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">User</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{payout.user?.name ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium break-all">{payout.user?.email ?? "-"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">Recipient</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Provider</dt><dd className="font-medium">{payout.recipient?.provider ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Account</dt><dd className="font-medium">{payout.recipient?.accountNumber ?? "-"}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
