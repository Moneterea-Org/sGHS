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
import type { InitiatedRedemption } from "@/lib/api/redemptions";
import { formatCurrency } from "@/lib/utils";

interface InitiatedRedemptionDetailsDialogProps {
  redemption: InitiatedRedemption;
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

export function InitiatedRedemptionDetailsDialog({ redemption, children }: InitiatedRedemptionDetailsDialogProps) {
  const metadataEntries = Object.entries(redemption.metadata ?? {});
  const status = redemption.status?.toUpperCase() ?? "AWAITING_SGHS";

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
          <DialogTitle className="text-lg">Redemption details</DialogTitle>
          <DialogDescription className="text-sm">Review the initiated redemption data.</DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto min-h-0 px-6 pb-6 space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Redemption</p>
                <dl className="space-y-1 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">ID</dt>
                    <dd className="text-right font-medium break-all">{redemption.id}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="text-right">
                      <Badge variant="outline" className="text-xs">{status}</Badge>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="text-right font-medium">{formatDate(redemption.createdAt)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Received</dt>
                    <dd className="text-right font-medium">{formatDate(redemption.receivedAt)}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Amounts</p>
                <dl className="space-y-1 text-xs">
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
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">User</p>
                <dl className="space-y-1 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="text-right font-medium">{redemption.user?.name ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="text-right font-medium break-all">{redemption.user?.email ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">KYC</dt>
                    <dd className="text-right font-medium">{redemption.user?.kycStatus ?? "-"}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Transfer</p>
                <dl className="space-y-1 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Redeem method</dt>
                    <dd className="text-right font-medium">{redemption.redeemMethod ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Chain ID</dt>
                    <dd className="text-right font-medium">{redemption.chainId ?? "-"}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">From wallet</dt>
                    <dd className="font-medium break-all">{redemption.fromWallet?.address ?? "-"}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">User Tx Hash</dt>
                    <dd className="font-medium break-all">{redemption.userTxHash ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
          {redemption.toAccount && (
            <div className="rounded-lg border bg-muted/30 p-3 text-xs">
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Fiat account</p>
              <dl className="grid gap-2 sm:grid-cols-2">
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
            <div className="rounded-lg border bg-muted/30 p-3 text-xs">
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Metadata</p>
              <dl className="grid gap-2 sm:grid-cols-2">
                {metadataEntries.map(([key, value]) => (
                  <div key={key} className="flex flex-col">
                    <dt className="text-xs text-muted-foreground">{key}</dt>
                    <dd className="font-medium break-all">
                      {typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}