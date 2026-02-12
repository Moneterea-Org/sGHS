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
      <DialogContent className="sm:max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Payout details</DialogTitle>
          <DialogDescription>Review the completed payout and redemption reference.</DialogDescription>
        </DialogHeader>
        
        <div className="overflow-y-auto flex-1 pr-2">
          <div className="grid gap-6 lg:grid-cols-3 md:grid-cols-2">
            {/* Payout Info */}
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">Payout</p>
              <dl className="space-y-3 text-sm">
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Redemption ID</dt>
                  <dd className="font-medium break-all">{redemption.id}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>
                    <Badge variant="outline" className="text-green-600 border-green-500/30">{status}</Badge>
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="font-medium">{formatDate(redemption.createdAt)}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Paid at</dt>
                  <dd className="font-medium">{formatDate(redemption.completedAt)}</dd>
                </div>
                {redemption.payoutDate && (
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Payout date</dt>
                    <dd className="font-medium">{formatDate(redemption.payoutDate)}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Amounts */}
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">Amounts</p>
              <dl className="space-y-3 text-sm">
                <div className="space-y-1">
                  <dt className="text-muted-foreground">sGHS</dt>
                  <dd className="font-medium">{formatSghs(redemption.cryptoAmount)} sGHS</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Fiat</dt>
                  <dd className="font-medium">
                    {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Processing fee</dt>
                  <dd className="font-medium">
                    {formatCurrency(redemption.processingFee, { currency: redemption.currency })}
                  </dd>
                </div>
              </dl>
            </div>

            {/* User Info */}
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">User</p>
              <dl className="space-y-3 text-sm">
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="font-medium break-all">{redemption.user?.name ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="font-medium break-all">{redemption.user?.email ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">KYC</dt>
                  <dd className="font-medium">{redemption.user?.kycStatus ?? "-"}</dd>
                </div>
              </dl>
            </div>

            {/* Redemption / Transfer reference */}
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">Redemption reference</p>
              <dl className="space-y-3 text-sm">
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Redeem method</dt>
                  <dd className="font-medium">{redemption.redeemMethod ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">Chain ID</dt>
                  <dd className="font-medium">{redemption.chainId ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">From wallet</dt>
                  <dd className="font-medium font-mono break-all">{redemption.fromWallet?.address ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-muted-foreground">User Tx Hash</dt>
                  <dd className="font-medium font-mono break-all">{redemption.userTxHash ?? "-"}</dd>
                </div>
              </dl>
            </div>

            {/* Payout Reference */}
            {redemption.payoutReference && (
              <div className="space-y-4">
                <p className="text-sm font-semibold uppercase text-muted-foreground">Payout reference</p>
                <dl className="space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Reference</dt>
                    <dd className="font-medium font-mono break-all">{redemption.payoutReference}</dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Fiat Account */}
            {redemption.toAccount && (
              <div className="space-y-4">
                <p className="text-sm font-semibold uppercase text-muted-foreground">Fiat account</p>
                <dl className="space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="font-medium">{redemption.toAccount.provider ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Account name</dt>
                    <dd className="font-medium break-all">{redemption.toAccount.accountName ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Account number</dt>
                    <dd className="font-medium">{redemption.toAccount.accountNumber ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Type</dt>
                    <dd className="font-medium">{redemption.toAccount.type ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Metadata */}
            {metadataEntries.length > 0 && (
              <div className="space-y-4 lg:col-span-3 md:col-span-2">
                <p className="text-sm font-semibold uppercase text-muted-foreground">Metadata</p>
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {metadataEntries.map(([key, value]) => (
                    <div key={key} className="space-y-1">
                      <dt className="text-sm text-muted-foreground">{key}</dt>
                      <dd className="font-medium text-sm break-all">
                        {typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}