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
import type { InitiatedMint } from "@/lib/api/mints";
import { formatCurrency } from "@/lib/utils";

interface InitiatedMintDetailsDialogProps {
  mint: InitiatedMint;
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

export function InitiatedMintDetailsDialog({ mint, children }: InitiatedMintDetailsDialogProps) {
  const status = mint.status?.toUpperCase() ?? "INITIATED";
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Mint details</DialogTitle>
          <DialogDescription>Review the initiated mint request.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 pr-2">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">References</p>
                <dl className="mt-3 space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Mint ID</dt>
                    <dd className="font-medium font-mono break-all">{mint.id}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Deposit / Transaction ID</dt>
                    <dd className="font-medium font-mono break-all">{mint.depositId ?? "-"}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Mint</p>
                <dl className="mt-3 space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd><Badge variant="outline">{status}</Badge></dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="font-medium">{formatDate(mint.createdAt)}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Amounts</p>
                <dl className="mt-3 space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Fiat</dt>
                    <dd className="font-medium">{formatCurrency(mint.fiatAmount, { currency: mint.currency })}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">sGHS to mint</dt>
                    <dd className="font-medium">{formatSghs(mint.cryptoAmount)} sGHS</dd>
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
                    <dd className="font-medium">{mint.user?.name ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="font-medium break-all">{mint.user?.email ?? "-"}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p className="text-sm font-semibold uppercase text-muted-foreground">Source account</p>
                <dl className="mt-3 space-y-3 text-sm">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="font-medium">{mint.fromAccount?.provider ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Account</dt>
                    <dd className="font-medium">{mint.fromAccount?.accountNumber ?? "-"}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Account name</dt>
                    <dd className="font-medium">{mint.fromAccount?.accountName ?? "-"}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
