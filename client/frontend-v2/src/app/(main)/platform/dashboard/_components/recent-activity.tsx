"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { useDeposits } from "@/hooks/use-deposits";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import type { Deposit } from "@/lib/api/deposits";

interface RecentActivityProps {
  initialDeposits?: Deposit[];
  initialDepositsUpdatedAt?: number;
}

export function RecentActivity({ initialDeposits, initialDepositsUpdatedAt }: RecentActivityProps) {
  const { data } = useDeposits(undefined, initialDeposits, initialDepositsUpdatedAt);
  const deposits = data ?? initialDeposits ?? [];
  const recentDeposits = deposits.slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          RECENT ACTIVITY
        </p>
        {/* <Button variant="ghost" size="sm" className="h-auto gap-1 p-0" asChild>
          <Link href="/platform/stats/deposits-history">
            View all
            <ChevronRight className="size-3.5" />
          </Link>
        </Button> */}
      </div>
      {recentDeposits.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm text-muted-foreground">No transactions yet</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Start by depositing funds to your wallet
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recentDeposits.map((deposit) => {
            const amount = typeof deposit.amount === "string" ? parseFloat(deposit.amount) : deposit.amount;
            return (
              <div
                key={deposit.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">
                      {formatCurrency(amount, { currency: deposit.currency })}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {deposit.account.accountName}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(deposit.createdAt), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium capitalize">{deposit.status.toLowerCase()}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
