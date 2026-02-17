import { TrendingUp, Calendar } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { getAuthUser } from "@/middleware/auth-middleware";
import { Skeleton } from "@/components/ui/skeleton";

import { RedeemFormClient } from "./_components/redeem-form-client";
import { RedemptionLimitsCard } from "./_components/redemption-limits-card";

/**
 * Redeem Page - Static Shell + Client Data Fetching
 * 
 * Renders static shell immediately, then form component fetches data using React Query.
 * This provides faster initial page load and better perceived performance.
 */
export default async function RedeemPage() {
  // Only check auth - no data fetching on server
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 text-center">
          <h1 className="text-5xl font-extralight tracking-tight">Redeem sGHS Tokens</h1>
          <p className="mt-2 text-base text-muted-foreground/80">
            Convert your sGHS tokens back to GHS in your fiat account
          </p>
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Card - Limits & Info (Fetches data client-side) */}
          <div className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:h-fit">
            <Suspense
              fallback={
                <Card className="border-none shadow-lg">
                  <CardHeader className="pb-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-48 mt-2" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </CardContent>
                </Card>
              }
            >
              <RedemptionLimitsCard />
            </Suspense>
          </div>

          {/* Middle Card - Redeem Form (Fetches data client-side) */}
          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div className="space-y-6">
                  <Skeleton className="h-10 w-48" />
                  <Skeleton className="h-96 w-full" />
                </div>
              }
            >
              <RedeemFormClient />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}