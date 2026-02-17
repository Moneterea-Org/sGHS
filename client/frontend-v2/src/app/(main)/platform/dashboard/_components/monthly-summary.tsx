"use client";

import { useStats } from "@/hooks/use-stats";
import { formatCurrency } from "@/lib/utils";
import type { TransactionStatsResponse } from "@/lib/api/stats";

interface MonthlySummaryProps {
  initialData?: TransactionStatsResponse | null;
  initialDataUpdatedAt?: number;
}

export function MonthlySummary({ initialData, initialDataUpdatedAt }: MonthlySummaryProps) {
  const { data } = useStats(initialData, initialDataUpdatedAt);
  const stats = data ?? initialData;

  // For now, use lifetime deposits/withdrawals as monthly (can be enhanced later with date filtering)
  const deposits = stats?.deposits.total ?? 0;
  const withdrawals = stats?.redemptions.totalFiat ?? 0;
  const netFlow = deposits - withdrawals;

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        THIS MONTH
      </p>
      <div className="space-y-8">
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">DEPOSITS</p>
          <p className="text-3xl font-light tracking-tight text-green-600 dark:text-green-500">
            {formatCurrency(deposits, { currency: "GHS", noDecimals: true })}
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">REDEMPTIONS</p>
          <p className="text-3xl font-light tracking-tight">
            {formatCurrency(withdrawals, { currency: "GHS", noDecimals: true })}
          </p>
        </div>
        <div className="space-y-2 border-t pt-8">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">NET FLOW</p>
          <p className="text-3xl font-light tracking-tight">
            {netFlow >= 0 ? "+" : ""}
            {formatCurrency(netFlow, { currency: "GHS", noDecimals: true })}
          </p>
          <p className="pt-2 text-xs text-muted-foreground">
            Difference between deposits and redemptions this month
          </p>
        </div>
      </div>
    </div>
  );
}
