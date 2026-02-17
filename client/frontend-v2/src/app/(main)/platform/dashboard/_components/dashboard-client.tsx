"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardSummary } from "@/hooks/use-dashboard-summary";
import { BalanceCards } from "./balance-cards";
import { MonthlySummary } from "./monthly-summary";
import { QuickActions } from "./quick-actions";
import { RecentActivity } from "./recent-activity";
import { TotalPortfolioValue } from "./total-portfolio-value";

function DashboardSkeleton() {
  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex flex-col gap-8">
        <div className="space-y-2">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-12 w-72" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[2fr_1fr]">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    </div>
  );
}

export function DashboardClient() {
  const { data, isLoading, dataUpdatedAt } = useDashboardSummary();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const hasSummary = !!data;
  const initialDataUpdatedAt = hasSummary ? dataUpdatedAt : undefined;
  const balances = hasSummary ? data.balances : undefined;
  const stats = hasSummary ? data.stats : undefined;
  const deposits = hasSummary ? data.deposits : undefined;

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex flex-col gap-8">
        {/* Total Portfolio Value */}
        <TotalPortfolioValue initialData={balances} initialDataUpdatedAt={initialDataUpdatedAt} />

        {/* Balance Cards */}
        <BalanceCards initialData={balances} initialDataUpdatedAt={initialDataUpdatedAt} />

        {/* Quick Actions */}
        <QuickActions />

        {/* Recent Activity and Monthly Summary */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[2fr_1fr]">
          <RecentActivity
            initialDeposits={deposits}
            initialDepositsUpdatedAt={initialDataUpdatedAt}
          />
          <MonthlySummary initialData={stats} initialDataUpdatedAt={initialDataUpdatedAt} />
        </div>
      </div>
    </div>
  );
}
