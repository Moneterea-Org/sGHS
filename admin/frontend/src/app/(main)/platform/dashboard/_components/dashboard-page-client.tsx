"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

import { useDashboard } from "@/hooks/use-dashboard";
import { DashboardData } from "@/types/dashboard";

// Dynamically import heavy chart components (Recharts ~200KB)
const TransactionVolumeChart = dynamic(
  () => import("../components/transaction-volume-chart").then((mod) => ({
    default: mod.TransactionVolumeChart,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
    ssr: false,
  }
);

const ReserveBreakdown = dynamic(
  () => import("../components/reserve-breakdown").then((mod) => ({
    default: mod.ReserveBreakdown,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
    ssr: false,
  }
);

// Lightweight components can be imported normally
import { ComplianceStatus } from "../components/compliance-status";
import { PlatformInsights } from "../components/platform-insights";
import { PlatformMetricsOverview } from "../components/platform-metrics-overview";
import { PlatformQuickActions } from "../components/platform-quick-actions";
import { RecentSGHSTransactions } from "../components/recent-sghs-transactions";

interface DashboardPageClientProps {
  initialData?: DashboardData;
}

export function DashboardPageClient({
  initialData,
}: DashboardPageClientProps) {
  const { data, isLoading, error } = useDashboard(initialData);

  // Use data from query or fallback to initialData
  const currentData = data ?? initialData;

  // Show loading state only if we don't have initialData
  if (isLoading && !initialData) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Show error state only if we don't have any data
  if (error && !currentData) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[400px]">
        <div className="text-destructive">
          Error loading dashboard: {error.message}
        </div>
      </div>
    );
  }

  // If no data available, show empty state
  if (!currentData) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[400px]">
        <div className="text-muted-foreground">No dashboard data available</div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 px-6 pt-0">
      {/* Enhanced Header */}
      <div className="flex md:flex-row flex-col md:items-center justify-between gap-4 md:gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">
            sGHS Platform Dashboard
          </h1>
          <p className="text-muted-foreground">
            Monitor sGHS platform performance, compliance metrics, and reserve
            management in real-time
          </p>
        </div>
        <PlatformQuickActions />
      </div>

      {/* Main Dashboard Grid */}
      <div className="@container/main space-y-6">
        {/* Top Row - Platform Metrics */}
        <PlatformMetricsOverview data={currentData.metrics} />

        {/* Second Row - Charts in 6-6 columns */}
        <div className="grid gap-6 grid-cols-1 @5xl:grid-cols-2">
          <TransactionVolumeChart data={currentData.transactionData} />
          <ReserveBreakdown data={currentData.reserveBreakdown} />
        </div>

        {/* Third Row - Two Column Layout */}
        <div className="grid gap-6 grid-cols-1 @5xl:grid-cols-2">
          <RecentSGHSTransactions data={currentData.recentTransactions} />
          <ComplianceStatus data={currentData.complianceItems} />
        </div>

        {/* Fourth Row - Platform Insights */}
        <PlatformInsights
          userGrowth={currentData.userGrowth}
          userDemographics={currentData.userDemographics}
          regionsData={currentData.regionsData}
        />
      </div>
    </div>
  );
}

