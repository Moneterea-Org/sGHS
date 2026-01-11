import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getAuthUser } from "@/middleware/auth-middleware";
import { Skeleton } from "@/components/ui/skeleton";

import { BalanceOverviewClient } from "./_components/balance-overview-client";
import { QuickActions } from "./_components/quick-actions";
import { TransactionSummaryClient } from "./_components/transaction-summary-client";

/**
 * Dashboard Page - Static Shell + Client Data Fetching
 * 
 * This page renders a static shell immediately (no server-side data fetching),
 * then client components fetch data using React Query. This provides:
 * - Faster initial page load (shell renders immediately)
 * - Better perceived performance (content appears progressively)
 * - Automatic caching via React Query
 * - Background data refresh
 */
export default async function Page() {
  // Only check auth - no data fetching on server
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Render static shell immediately - client components will fetch data
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header - Static, renders immediately */}
        <header className="mb-16">
          <h1 className="text-5xl font-extralight tracking-tight">Dashboard</h1>
          <p className="mt-4 text-base text-muted-foreground/80">
            Your financial overview at a glance
          </p>
        </header>

        {/* Main Content - Client components fetch data */}
        <div className="space-y-16">
          {/* Balance Overview - Fetches data client-side with React Query */}
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-32 w-full" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                </div>
              </div>
            }
          >
            <BalanceOverviewClient
              initialFiatBalance="0"
              initialSGHSBalance="0"
            />
          </Suspense>
          
          {/* Quick Actions - Static, no data needed */}
          <QuickActions />
          
          {/* Transaction Summary - Fetches data client-side with React Query */}
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="space-y-2">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
            }
          >
            <TransactionSummaryClient />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
