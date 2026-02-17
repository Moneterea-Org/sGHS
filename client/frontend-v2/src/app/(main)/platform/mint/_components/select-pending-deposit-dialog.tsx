"use client";

import { useMemo } from "react";
import { Building2, Smartphone, Plus, Clock, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";
import type { Deposit } from "@/lib/api/deposits";
import type { DepositChannel } from "./schema";

interface SelectPendingDepositDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pendingDeposits: Deposit[];
  onSelectDeposit: (deposit: Deposit) => void;
  onCreateNew: () => void;
}

export function SelectPendingDepositDialog({
  open,
  onOpenChange,
  pendingDeposits,
  onSelectDeposit,
  onCreateNew,
}: SelectPendingDepositDialogProps) {
  const sortedDeposits = useMemo(() => {
    return [...pendingDeposits].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [pendingDeposits]);

  const formatAmount = (amount: number | string) => {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return num.toLocaleString("en-GH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Pending</Badge>;
      case "AWAITING_PAYMENT":
        return <Badge variant="outline" className="text-orange-600 border-orange-600">Awaiting Payment</Badge>;
      case "PROCESSING":
        return <Badge variant="outline" className="text-blue-600 border-blue-600">Processing</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="size-5" />
            Pending Mints Found
          </DialogTitle>
          <DialogDescription>
            You have {pendingDeposits.length} pending mint{pendingDeposits.length !== 1 ? "s" : ""} awaiting verification.
            Select one to continue, or create a new mint.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[300px] pr-4">
          <div className="space-y-3">
            {sortedDeposits.map((deposit) => {
              const channel: DepositChannel = deposit.account.type;
              const Icon = channel === "BANK" ? Building2 : Smartphone;

              return (
                <button
                  key={deposit.id}
                  type="button"
                  onClick={() => onSelectDeposit(deposit)}
                  className="w-full rounded-lg border p-4 text-left transition-all hover:border-primary hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="rounded-full bg-muted p-2">
                        <Icon className="size-4 text-muted-foreground" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">
                            GHS {formatAmount(deposit.amount)}
                          </span>
                          {getStatusBadge(deposit.status)}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {deposit.account.provider} • {channel === "BANK" ? "Bank Transfer" : "Mobile Money"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Ref: <span className="font-mono">{deposit.reference}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(deposit.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>

        <Separator />

        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            onClick={onCreateNew}
          >
            <Plus className="size-4" />
            Create New Mint
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Creating a new deposit will start a fresh transaction.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
