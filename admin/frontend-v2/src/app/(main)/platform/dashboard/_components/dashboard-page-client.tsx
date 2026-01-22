"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardData } from "@/hooks/use-dashboard";
import type { DashboardDataResponse } from "@/lib/api/dashboard";

import { MetricsCards } from "./metrics-cards";
import { TransactionVolumeChart } from "./transaction-volume-chart";
import { ReserveBreakdown } from "./reserve-breakdown";
import { RecentTransactions } from "./recent-transactions";
import { ComplianceStatus } from "./compliance-status";
import { PlatformInsights } from "./platform-insights";

function DashboardPageSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

export function DashboardPageClient({
  initialData,
  initialDataUpdatedAt,
}: {
  initialData: DashboardDataResponse;
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useDashboardData(initialData, initialDataUpdatedAt);
  const dashboardData = data ?? initialData;

  if (isLoading && !initialData) {
    return <DashboardPageSkeleton />;
  }

  if (error && !initialData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Unable to load dashboard data. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div>
        <h2 className="text-2xl font-bold">Platform Dashboard</h2>
        <p className="text-muted-foreground text-sm">Overview of platform metrics, transactions, and compliance status.</p>
      </div>

      <MetricsCards metrics={dashboardData.metrics} />

      <div className="grid gap-4 md:grid-cols-2">
        <TransactionVolumeChart data={dashboardData.transactionData} />
        <ReserveBreakdown data={dashboardData.reserveBreakdown} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <RecentTransactions transactions={dashboardData.recentTransactions} />
        <ComplianceStatus items={dashboardData.complianceItems} />
      </div>

      <PlatformInsights
        userGrowth={dashboardData.userGrowth}
        userDemographics={dashboardData.userDemographics}
        regionsData={dashboardData.regionsData}
        metrics={dashboardData.metrics}
      />
    </div>
  );
}

