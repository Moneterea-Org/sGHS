import { TrendingUp, Calendar } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { getAuthUser, serverApi } from "@/middleware/auth-middleware";
import { ApiStatsResponse } from "@/services/user-stats.service";
import { UserLimits } from "@/types/limits";

import { RedeemFormClient } from "./_components/redeem-form-client";

export default async function RedeemPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch token balance server-side from stats endpoint
  let availableBalance = 0;
  let initialStats: ApiStatsResponse | null = null;
  let initialBalances: any = null;
  let limitsData: UserLimits | null = null;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch balances (includes per-chain breakdown)
      const balancesResponse = await serverApi.get("/users/balances", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (balancesResponse.data) {
        initialBalances = balancesResponse.data;
        availableBalance = balancesResponse.data.token?.balance || 0;
      }

      // Fetch stats from endpoint (includes token.currentBalance)
      const statsResponse = await serverApi.get("/transactions/fiat/stats", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (statsResponse.data) {
        initialStats = statsResponse.data;
        // Use stats balance if available (more accurate)
        if (statsResponse.data.token?.currentBalance) {
          availableBalance = statsResponse.data.token.currentBalance;
        }
      }

      // Fetch user limits
      const limitsResponse = await serverApi.get("/limits", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (limitsResponse.data) {
        limitsData = limitsResponse.data;
      }
    }
  } catch (error) {
    console.error("Failed to fetch stats or limits:", error);
    // Continue with 0 balance - component will handle gracefully
  }

  // Calculate remaining limits
  const dailyRedemptionLimit = limitsData ? parseFloat(limitsData.dailyRedemptionLimit || "0") : 0;
  const monthlyRedemptionLimit = limitsData ? parseFloat(limitsData.monthlyRedemptionLimit || "0") : 0;
  const dailyWithdrawn = limitsData ? parseFloat(limitsData.dailyWithdrawn || "0") : 0;
  const monthlyWithdrawn = limitsData ? parseFloat(limitsData.monthlyWithdrawn || "0") : 0;
  const remainingDailyLimit = Math.max(0, dailyRedemptionLimit - dailyWithdrawn);
  const remainingMonthlyLimit = Math.max(0, monthlyRedemptionLimit - monthlyWithdrawn);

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
          {/* Left Card - Limits & Info */}
          <div className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:h-fit">
            <Card className="border-none shadow-lg">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <TrendingUp className="size-5 text-primary" />
                  Redemption Limits
                </CardTitle>
                <CardDescription className="text-xs">
                  Your current redemption limits and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Daily Limit
                      </span>
                      <Calendar className="size-4 text-muted-foreground" />
                    </div>
                    <p className="text-2xl font-light tabular-nums text-foreground">
                      {formatCurrency(remainingDailyLimit, {
                        currency: "GHS",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Remaining of{" "}
                      {formatCurrency(dailyRedemptionLimit, { currency: "GHS" })}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Monthly Limit
                      </span>
                      <Calendar className="size-4 text-muted-foreground" />
                    </div>
                    <p className="text-2xl font-light tabular-nums text-foreground">
                      {formatCurrency(remainingMonthlyLimit, {
                        currency: "GHS",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Remaining of{" "}
                      {formatCurrency(monthlyRedemptionLimit, { currency: "GHS" })}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="text-xs text-muted-foreground text-center pt-2">
                  <p className="font-medium mb-1">Single Transaction Limit</p>
                  <p className="text-sm">
                    {formatCurrency(
                      limitsData ? parseFloat(limitsData.singleRedemptionLimit || "0") : 0,
                      { currency: "GHS" }
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle Card - Redeem Form */}
          <div className="lg:col-span-6">
            <RedeemFormClient 
              initialBalance={availableBalance} 
              initialStats={initialStats}
              initialBalances={initialBalances}
            />
          </div>
        </div>
      </div>
    </div>
  );
}