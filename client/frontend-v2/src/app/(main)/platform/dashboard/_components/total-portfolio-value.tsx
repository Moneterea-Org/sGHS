"use client";

import { useBalances } from "@/hooks/use-balances";
import { formatCurrency } from "@/lib/utils";
import type { BalancesResponse } from "@/lib/api/balances";

interface TotalPortfolioValueProps {
  initialData?: BalancesResponse | null;
  initialDataUpdatedAt?: number;
}

export function TotalPortfolioValue({ initialData, initialDataUpdatedAt }: TotalPortfolioValueProps) {
  const { data } = useBalances(initialData, initialDataUpdatedAt);
  const balances = data ?? initialData;
  console.log("balances", balances);

  // Use netPlatformBalance if balance is 0 but we have platform tracked data
  const tokenBalance = balances?.token?.balance ?? 0;
  const netPlatformBalance = balances?.token?.platformTracked?.net ?? 0;
  const sghsBalance = tokenBalance > 0 ? tokenBalance : (netPlatformBalance > 0 ? netPlatformBalance : 0);
  
  const totalValue = (balances?.fiat?.available ?? 0) + sghsBalance;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        TOTAL PORTFOLIO VALUE
      </p>
      <p className="text-5xl md:text-6xl font-light tracking-tight">
        {formatCurrency(totalValue, { currency: "GHS", noDecimals: true })}
      </p>
    </div>
  );
}
