import { getBalancesServer } from "@/lib/api/balances.server";
import { getStatsServer } from "@/lib/api/stats.server";
import { getDepositsServer } from "@/lib/api/deposits.server";
import { TotalPortfolioValue } from "./_components/total-portfolio-value";
import { BalanceCards } from "./_components/balance-cards";
import { QuickActions } from "./_components/quick-actions";
import { RecentActivity } from "./_components/recent-activity";
import { MonthlySummary } from "./_components/monthly-summary";

export default async function DashboardPage() {
  // Fetch all initial data in parallel for optimal page load speed
  const [balances, stats, deposits] = await Promise.all([
    getBalancesServer(),
    getStatsServer(),
    getDepositsServer(),
  ]);

  const initialDataUpdatedAt = Date.now();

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
