"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { RedeemFlow } from "./redeem-flow";
import { useBalances } from "@/hooks/use-balances";
import { useFullStats } from "@/hooks/use-user-stats";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import type { RedeemConfirmResponse } from "@/services/redeem.service";
import type { UserBalances } from "@/services/balances.service";
import { Skeleton } from "@/components/ui/skeleton";

interface RedeemFormClientProps {
  initialBalance?: number;
  initialStats?: ApiStatsResponse | null;
  initialBalances?: UserBalances | null;
}

export function RedeemFormClient({ 
  initialBalance: initialBalanceProp, 
  initialStats: initialStatsProp, 
  initialBalances: initialBalancesProp 
}: RedeemFormClientProps = {}) {
  const router = useRouter();

  // Fetch data client-side using React Query
  const { data: balances, isLoading: isLoadingBalances } = useBalances(initialBalancesProp ?? undefined);
  const { data: stats, isLoading: isLoadingStats } = useFullStats(initialStatsProp ?? undefined);

  // Calculate available balance from fetched data
  const availableBalance = useMemo(() => {
    if (initialBalanceProp !== undefined) return initialBalanceProp;
    // Prioritize stats balance (more accurate), then balances, then 0
    return stats?.token?.currentBalance ?? balances?.token?.balance ?? 0;
  }, [initialBalanceProp, stats, balances]);

  // Show loading state while data is being fetched
  if ((isLoadingBalances || isLoadingStats) && !initialBalancesProp && !initialStatsProp) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const handleRedeem = async (confirmData: RedeemConfirmResponse) => {
    // Store confirm data in localStorage for the success page
    if (confirmData?.redemptionId) {
      localStorage.setItem(`redeem_${confirmData.redemptionId}`, JSON.stringify(confirmData));
      // Redirect to success page with redemption ID
      router.push(`/platform/redeem/${confirmData.redemptionId}/success`);
    }
  };

  return (
    <RedeemFlow 
      availableBalance={availableBalance} 
      initialStats={stats ?? initialStatsProp ?? null} 
      initialBalances={balances ?? initialBalancesProp ?? null} 
      onRedeem={handleRedeem} 
    />
  );
}

