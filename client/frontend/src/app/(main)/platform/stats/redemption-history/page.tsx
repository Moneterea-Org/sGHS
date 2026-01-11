import { redirect } from "next/navigation";

import { getAuthUser } from "@/middleware/auth-middleware";

import { TransactionHistoryClient } from "./_components/transaction-history-client";

/**
 * Redemption History Page - Static Shell + Client Data Fetching
 * 
 * Renders static shell immediately, then client component fetches data using React Query.
 * This provides faster initial page load and better perceived performance.
 */
export default async function RedemptionHistoryPage() {
  // Only check auth - no data fetching on server
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Render static shell immediately - client component will fetch data
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Redemption Transaction History</h1>
          <p className="text-muted-foreground">
            View your complete sGHS redemption transaction history and activity.
          </p>
        </div>
      </div>
      <TransactionHistoryClient />
    </div>
  );
}

