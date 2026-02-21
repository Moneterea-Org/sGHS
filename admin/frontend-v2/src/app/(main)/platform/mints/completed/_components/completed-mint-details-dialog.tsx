"use client";

import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { CompletedMint } from "@/lib/api/mints";
import { formatCurrency } from "@/lib/utils";

interface CompletedMintDetailsDialogProps {
  mint: CompletedMint;
  children: React.ReactNode;
}

const formatDate = (v?: string | null) =>
  v ? (() => { try { return format(new Date(v), "MMM d, yyyy 'at' h:mm a"); } catch { return "-"; } })() : "-";
const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function CompletedMintDetailsDialog({ mint, children }: CompletedMintDetailsDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Completed mint details</DialogTitle>
          <DialogDescription>Mint completed successfully.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 pr-2 grid gap-6 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">References</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Mint ID</dt><dd className="font-medium font-mono break-all">{mint.id}</dd></div>
                <div><dt className="text-muted-foreground">Deposit / Transaction ID</dt><dd className="font-medium font-mono break-all">{mint.depositId ?? "-"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">Mint</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Status</dt><dd><Badge variant="outline">COMPLETED</Badge></dd></div>
                <div><dt className="text-muted-foreground">Tx Hash</dt><dd className="font-mono text-xs break-all">{mint.txHash ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Completed</dt><dd className="font-medium">{formatDate(mint.completedAt ?? mint.createdAt)}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">Amounts</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Fiat</dt><dd className="font-medium">{formatCurrency(mint.fiatAmount, { currency: mint.currency })}</dd></div>
                <div><dt className="text-muted-foreground">sGHS</dt><dd className="font-medium">{formatSghs(mint.cryptoAmount)} sGHS</dd></div>
              </dl>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase text-muted-foreground">User</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{mint.user?.name ?? "-"}</dd></div>
                <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium break-all">{mint.user?.email ?? "-"}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
