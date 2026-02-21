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
import type { PendingRedemption } from "@/lib/api/redemptions";
import { formatCurrency } from "@/lib/utils";

interface PendingRedemptionDetailsDialogProps {
  redemption: PendingRedemption;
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

export function PendingRedemptionDetailsDialog({ redemption, children }: PendingRedemptionDetailsDialogProps) {
  const metadataEntries = Object.entries(redemption.metadata ?? {});
  const statusRaw = redemption.status?.toUpperCase() ?? "PENDING";
  const status = statusRaw === "BURNED" ? "BURNT" : statusRaw;
  const isBurned = redemption.status?.toLowerCase() === "burned";
  const burnedRedemption = isBurned && "burnedAt" in redemption ? redemption : null;

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Redemption details</DialogTitle>
          <DialogDescription>Review the pending redemption data.</DialogDescription>
        </DialogHeader>
        
        <div className="overflow-y-auto flex-1 pr-2">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Redemption</p>
                <dl className="mt-3 space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">ID</dt>
                    <dd className="font-medium break-all">{redemption.id}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd>
                      <Badge variant="outline" className={isBurned ? "text-orange-600 border-orange-500/30" : ""}>
                        {status}
                      </Badge>
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="font-medium">{formatDate(redemption.createdAt)}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Received</dt>
                    <dd className="font-medium">{formatDate(redemption.receivedAt)}</dd>
                  </div>
                  {burnedRedemption?.burnedAt != null ? (
                    <div className="space-y-1">
                      <dt className="text-muted-foreground">Burnt at</dt>
                      <dd className="font-medium">{formatDate(String(burnedRedemption.burnedAt))}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Amounts</p>
                <dl className="mt-3 space-y-3 text-sm">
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
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">User</p>
                <dl className="mt-3 space-y-3 text-sm">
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
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Transfer</p>
                <dl className="mt-3 space-y-3 text-sm">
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
            </div>
          </div>
          
          {redemption.toAccount && (
            <div className="mt-6 rounded-lg border bg-muted/30 p-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">Fiat account</p>
              <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Provider</dt>
                  <dd className="font-medium text-sm">{redemption.toAccount.provider ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Account name</dt>
                  <dd className="font-medium text-sm break-all">{redemption.toAccount.accountName ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Account number</dt>
                  <dd className="font-medium text-sm">{redemption.toAccount.accountNumber ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Type</dt>
                  <dd className="font-medium text-sm">{redemption.toAccount.type ?? "-"}</dd>
                </div>
              </dl>
            </div>
          )}
          
          {metadataEntries.length > 0 && (
            <div className="mt-6 rounded-lg border bg-muted/30 p-4">
              <p className="text-sm font-semibold uppercase text-muted-foreground">Metadata</p>
              <dl className="mt-3 grid gap-4 sm:grid-cols-2">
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
      </DialogContent>
    </Dialog>
  );
}