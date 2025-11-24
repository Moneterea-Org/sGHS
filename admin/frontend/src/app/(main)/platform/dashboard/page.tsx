import { ComplianceStatus } from "./components/compliance-status";
import { PlatformInsights } from "./components/platform-insights";
import { PlatformMetricsOverview } from "./components/platform-metrics-overview";
import { PlatformQuickActions } from "./components/platform-quick-actions";
import { RecentSGHSTransactions } from "./components/recent-sghs-transactions";
import { ReserveBreakdown } from "./components/reserve-breakdown";
import { TransactionVolumeChart } from "./components/transaction-volume-chart";

export default function SGHSPlatformDashboard() {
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
        <PlatformMetricsOverview />

        {/* Second Row - Charts in 6-6 columns */}
        <div className="grid gap-6 grid-cols-1 @5xl:grid-cols-2">
          <TransactionVolumeChart />
          <ReserveBreakdown />
        </div>

        {/* Third Row - Two Column Layout */}
        <div className="grid gap-6 grid-cols-1 @5xl:grid-cols-2">
          <RecentSGHSTransactions />
          <ComplianceStatus />
        </div>

        {/* Fourth Row - Platform Insights */}
        <PlatformInsights />
      </div>
    </div>
  );
}
