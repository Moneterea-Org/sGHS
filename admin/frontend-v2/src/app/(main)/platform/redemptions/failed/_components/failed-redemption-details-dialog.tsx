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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FailedRedemption } from "@/lib/api/redemptions";
import { formatCurrency } from "@/lib/utils";

interface FailedRedemptionDetailsDialogProps {
  redemption: FailedRedemption;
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

export function FailedRedemptionDetailsDialog({ redemption, children }: FailedRedemptionDetailsDialogProps) {
  const metadataEntries = Object.entries(redemption.metadata ?? {});
  const status = redemption.status?.toUpperCase() ?? "FAILED";
  const tokensRefunded = Boolean((redemption.metadata as Record<string, unknown> | undefined)?.tokensRefunded);

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
          <DialogTitle className="text-lg">Failed redemption details</DialogTitle>
          <DialogDescription className="text-sm">Review the failure context and transaction data.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="overview" className="flex-1 flex flex-col min-h-0 px-6 pb-6">
          <TabsList className={metadataEntries.length > 0 ? "grid w-full grid-cols-5 flex-shrink-0" : "grid w-full grid-cols-4 flex-shrink-0"}>
            <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
            <TabsTrigger value="user" className="text-xs">User</TabsTrigger>
            <TabsTrigger value="transfer" className="text-xs">Transfer</TabsTrigger>
            <TabsTrigger value="failure" className="text-xs">Failure</TabsTrigger>
            {metadataEntries.length > 0 && <TabsTrigger value="metadata" className="text-xs">Metadata</TabsTrigger>}
          </TabsList>
          
          <div className="flex-1 overflow-y-auto min-h-0 mt-4">
            <TabsContent value="overview" className="space-y-3 mt-0">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Redemption</p>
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
                      <dt className="text-muted-foreground">Failed</dt>
                      <dd className="text-right font-medium">{formatDate(redemption.failedAt)}</dd>
                    </div>
                  </dl>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Amounts</p>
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
            </TabsContent>

            <TabsContent value="user" className="space-y-3 mt-0">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">User Information</p>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="text-right font-medium">{redemption.user?.name ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="text-right font-medium break-all">{redemption.user?.email ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">KYC Status</dt>
                    <dd className="text-right font-medium">{redemption.user?.kycStatus ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            </TabsContent>

            <TabsContent value="transfer" className="space-y-3 mt-0">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Transfer Details</p>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Redeem method</dt>
                    <dd className="text-right font-medium">{(redemption as any).redeemMethod ?? "-"}</dd>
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
            </TabsContent>

            <TabsContent value="failure" className="space-y-3 mt-0">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Failure Information</p>
                <dl className="space-y-2">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">Reason</dt>
                    <dd className="font-medium break-words whitespace-pre-wrap">{redemption.failureReason ?? "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Refunded</dt>
                    <dd className="font-medium">{tokensRefunded ? "Yes" : "No"}</dd>
                  </div>
                </dl>
              </div>
            </TabsContent>

            {metadataEntries.length > 0 && (
              <TabsContent value="metadata" className="space-y-3 mt-0">
                <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Metadata</p>
                  <dl className="space-y-2">
                    {metadataEntries.map(([key, value]) => (
                      <div key={key} className="flex flex-col gap-0.5">
                        <dt className="text-xs text-muted-foreground font-medium">{key}</dt>
                        <dd className="font-mono text-[10px] break-words whitespace-pre-wrap bg-background p-2 rounded border">
                          {typeof value === "string" || typeof value === "number" ? (
                            String(value)
                          ) : (
                            JSON.stringify(value, null, 2)
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </TabsContent>
            )}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}