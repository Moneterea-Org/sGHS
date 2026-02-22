"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboardData } from "@/hooks/use-dashboard";
import type { DashboardDataResponse } from "@/lib/api/dashboard";

import { MetricsCards } from "./metrics-cards";
import { TransactionVolumeChart } from "./transaction-volume-chart";
import { ReserveBreakdown } from "./reserve-breakdown";
import { RecentTransactions } from "./recent-transactions";
import { ComplianceStatus } from "./compliance-status";
import { PlatformInsights } from "./platform-insights";
import { OnchainDashboard } from "./onchain-dashboard";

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
  initialData?: DashboardDataResponse | null;
  initialDataUpdatedAt?: number;
}) {
  const { data, error, isLoading } = useDashboardData(initialData ?? undefined, initialDataUpdatedAt);
  const dashboardData = data ?? initialData;

  if (isLoading && !dashboardData) {
    return <DashboardPageSkeleton />;
  }

  if (error && !dashboardData) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Unable to load dashboard data. Please try again.
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return <DashboardPageSkeleton />;
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Tabs defaultValue="overview" className="flex flex-col gap-4 md:gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Platform Dashboard</h2>
            <p className="text-muted-foreground text-sm">Overview of platform metrics, transactions, and compliance status.</p>
          </div>
          <TabsList className="h-9 w-full sm:w-auto shrink-0">
            <TabsTrigger value="overview" className="flex-1 sm:flex-initial">Overview</TabsTrigger>
            <TabsTrigger value="onchain" className="flex-1 sm:flex-initial">Onchain</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-0 flex flex-col gap-4 md:gap-6">
          <MetricsCards metrics={dashboardData.metrics} onchainChains={dashboardData.onchainChains} />
          <div className="grid gap-4 grid-cols-1 md:grid-cols-[2fr_1fr]">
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
        </TabsContent>

        <TabsContent value="onchain" className="mt-0">
          <OnchainDashboard data={dashboardData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

