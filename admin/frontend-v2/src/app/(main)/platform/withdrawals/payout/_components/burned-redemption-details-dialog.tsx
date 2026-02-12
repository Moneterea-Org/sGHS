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
import type { BurnedRedemption } from "@/lib/api/redemptions";
import { formatCurrency } from "@/lib/utils";

interface BurnedRedemptionDetailsDialogProps {
  redemption: BurnedRedemption;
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

export function BurnedRedemptionDetailsDialog({ redemption, children }: BurnedRedemptionDetailsDialogProps) {
  const metadataEntries = Object.entries(redemption.metadata ?? {});
  const status = redemption.status?.toUpperCase() === "BURNED" ? "BURNT" : (redemption.status?.toUpperCase() ?? "BURNT");

  const Section = ({
    title,
    children,
    className = "",
  }: {
    title: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={`min-w-0 overflow-visible ${className}`}>
      <p className="text-xs font-semibold uppercase text-muted-foreground">{title}</p>
      <dl className="mt-1.5 space-y-1.5 text-sm">{children}</dl>
    </div>
  );

  const Row = ({ label, value, fullWidth = false }: { label: string; value: React.ReactNode; fullWidth?: boolean }) => (
    <div className={fullWidth ? "space-y-1" : "flex justify-between gap-2"}>
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={`font-medium ${fullWidth ? "break-all font-mono text-xs" : "min-w-0 break-all text-right"}`}>{value}</dd>
    </div>
  );

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] !max-w-6xl overflow-hidden flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle>Payout details</DialogTitle>
          <DialogDescription>Review the pending payout (sGHS already burned, ready for disbursement).</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 min-h-0 pr-1">
          {/* Row 1: Payout | Amounts — Row 2: User | Redemption reference */}
          <div className="grid grid-cols-2 gap-4">
            <Section title="Payout">
              <Row label="Redemption ID" value={redemption.id} fullWidth />
              <Row label="Status" value={<Badge variant="outline" className="text-orange-600 border-orange-500/30 text-xs">{status}</Badge>} />
              <Row label="Created" value={formatDate(redemption.createdAt)} />
              <Row label="Burnt at" value={formatDate(redemption.burnedAt)} />
            </Section>
            <Section title="Amounts">
              <Row label="sGHS" value={`${formatSghs(redemption.cryptoAmount)} sGHS`} />
              <Row label="Fiat" value={formatCurrency(redemption.fiatAmount, { currency: redemption.currency })} />
              <Row label="Processing fee" value={formatCurrency(redemption.processingFee, { currency: redemption.currency })} />
            </Section>
            <Section title="User">
              <Row label="Name" value={redemption.user?.name ?? "-"} />
              <Row label="Email" value={redemption.user?.email ?? "-"} />
              <Row label="KYC" value={redemption.user?.kycStatus ?? "-"} />
            </Section>
            <Section title="Redemption reference">
              <Row label="Redeem method" value={redemption.redeemMethod ?? "-"} />
              <Row label="Chain ID" value={redemption.chainId ?? "-"} />
              <Row label="From wallet" value={redemption.fromWallet?.address ?? "-"} fullWidth />
              <Row label="User Tx Hash" value={redemption.userTxHash ?? "-"} fullWidth />
            </Section>
          </div>

          {/* Second row: Burn Tx, Fiat account, Metadata — 2 per row */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {redemption.burnTxHash && (
              <div className="rounded-lg border bg-muted/30 p-3 text-sm min-w-0 overflow-visible">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Burn transaction</p>
                <dl className="mt-2 space-y-2">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">Burn Tx Hash</dt>
                    <dd className="break-all font-mono text-xs overflow-visible whitespace-normal">{redemption.burnTxHash}</dd>
                  </div>
                  {redemption.burnedAt && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs text-muted-foreground">Burned at</dt>
                      <dd className="font-medium">{formatDate(redemption.burnedAt)}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
            {redemption.toAccount && (
              <div className="rounded-lg border bg-muted/30 p-3 text-sm min-w-0 overflow-visible">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Fiat account</p>
                <dl className="mt-2 space-y-2">
                  <Row label="Provider" value={redemption.toAccount.provider ?? "-"} />
                  <Row label="Account name" value={redemption.toAccount.accountName ?? "-"} />
                  <Row label="Account number" value={redemption.toAccount.accountNumber ?? "-"} />
                  <Row label="Type" value={redemption.toAccount.type ?? "-"} />
                </dl>
              </div>
            )}
            {metadataEntries.length > 0 && (
              <div className="rounded-lg border bg-muted/30 p-3 text-sm min-w-0 overflow-visible sm:col-span-2">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Metadata</p>
                <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {metadataEntries.map(([key, value]) => {
                    const displayValue = typeof value === "string" || typeof value === "number" ? String(value) : JSON.stringify(value);
                    return (
                      <Row
                        key={key}
                        label={key}
                        value={displayValue}
                        fullWidth
                      />
                    );
                  })}
                </dl>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

