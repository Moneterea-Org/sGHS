"use client";

import { format } from "date-fns";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { CompletedRedemption } from "@/lib/api/redemptions";
import { formatCurrency } from "@/lib/utils";

interface CompletedRedemptionDetailsDialogProps {
  redemption: CompletedRedemption;
  children: React.ReactNode;
}

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "-";
  }
};

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function CompletedRedemptionDetailsDialog({ redemption, children }: CompletedRedemptionDetailsDialogProps) {
  const metadataEntries = Object.entries(redemption.metadata ?? {});
  const status = redemption.status?.toUpperCase() ?? "COMPLETED";

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Redemption details</DialogTitle>
          <DialogDescription>Review the completed redemption data.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Redemption</p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">ID</dt>
                  <dd className="text-right font-medium">{redemption.id}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="text-right">
                    <Badge variant="outline" className="text-green-600 border-green-500/30">{status}</Badge>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="text-right font-medium">{formatDate(redemption.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Completed</dt>
                  <dd className="text-right font-medium">{formatDate(redemption.completedAt)}</dd>
                </div>
                {redemption.payoutDate && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Payout date</dt>
                    <dd className="text-right font-medium">{formatDate(redemption.payoutDate)}</dd>
                  </div>
                )}
              </dl>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Amounts</p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">sGHS</dt>
                  <dd className="text-right font-medium">{formatSghs(redemption.cryptoAmount)} sGHS</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Fiat</dt>
                  <dd className="text-right font-medium">
                    {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Processing fee</dt>
                  <dd className="text-right font-medium">
                    {formatCurrency(redemption.processingFee, { currency: redemption.currency })}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">User</p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="text-right font-medium">{redemption.user?.name ?? "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="text-right font-medium">{redemption.user?.email ?? "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">KYC</dt>
                  <dd className="text-right font-medium">{redemption.user?.kycStatus ?? "-"}</dd>
                </div>
              </dl>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Transfer</p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Redeem method</dt>
                  <dd className="text-right font-medium">{redemption.redeemMethod ?? "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Chain ID</dt>
                  <dd className="text-right font-medium">{redemption.chainId ?? "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">From wallet</dt>
                  <dd className="text-right font-medium">{redemption.fromWallet?.address ?? "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">User Tx Hash</dt>
                  <dd className="text-right font-medium">{redemption.userTxHash ?? "-"}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
        {redemption.payoutReference && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Payout</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Payout reference</dt>
                <dd className="font-medium font-mono">{redemption.payoutReference}</dd>
              </div>
              {redemption.payoutDate && (
                <div className="flex flex-col">
                  <dt className="text-xs text-muted-foreground">Payout date</dt>
                  <dd className="font-medium">{formatDate(redemption.payoutDate)}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
        {redemption.toAccount && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Fiat account</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Provider</dt>
                <dd className="font-medium">{redemption.toAccount.provider ?? "-"}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Account name</dt>
                <dd className="font-medium">{redemption.toAccount.accountName ?? "-"}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Account number</dt>
                <dd className="font-medium">{redemption.toAccount.accountNumber ?? "-"}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Type</dt>
                <dd className="font-medium">{redemption.toAccount.type ?? "-"}</dd>
              </div>
            </dl>
          </div>
        )}
        {metadataEntries.length > 0 && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Metadata</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="flex flex-col">
                  <dt className="text-xs text-muted-foreground">{key}</dt>
                  <dd className="font-medium">
                    {typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

