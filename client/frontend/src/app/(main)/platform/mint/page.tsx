import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { TrendingUp, Calendar } from "lucide-react";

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
import { UserBalances } from "@/services/balances.service";
import { UserLimits } from "@/types/limits";

import { MintFormClient } from "./_components/mint-form-client";

export default async function MintPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch fiat account balance server-side
  let availableBalance = 0;
  let initialBalances: UserBalances | null = null;
  let limitsData: UserLimits | null = null;

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      // Fetch user balances from new endpoint
      const balancesResponse = await serverApi.get("/users/balances", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      if (balancesResponse.data) {
        initialBalances = balancesResponse.data;
        // Extract fiat available balance
        availableBalance = balancesResponse.data.fiat?.available ?? 0;
      }

      // Fetch user limits
      const limitsResponse = await serverApi.get("/limits", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      console.log("Limits response data:", JSON.stringify(limitsResponse.data, null, 2));

      if (limitsResponse.data) {
        limitsData = limitsResponse.data;
      }
    }
  } catch (error) {
    console.error("Failed to fetch balances or limits:", error);
    // Continue with 0 balance - component will handle gracefully
  }

  // Calculate remaining limits - prefer API-provided values, fallback to calculation
  const dailyMintLimit = limitsData
    ? parseFloat(String(limitsData.dailyMintLimit || "0"))
    : 0;
  const monthlyMintLimit = limitsData
    ? parseFloat(String(limitsData.monthlyMintLimit || "0"))
    : 0;
  const dailyMinted = limitsData
    ? parseFloat(String(limitsData.dailyMintUsed || limitsData.dailyMinted || "0"))
    : 0;
  const monthlyMinted = limitsData
    ? parseFloat(String(limitsData.monthlyMintUsed || limitsData.monthlyMinted || "0"))
    : 0;
  
  // Use API-provided remaining if available, otherwise calculate
  const remainingDailyLimit = limitsData?.dailyMintRemaining !== undefined && limitsData?.dailyMintRemaining !== null
    ? parseFloat(String(limitsData.dailyMintRemaining))
    : Math.max(0, dailyMintLimit - dailyMinted);
  const remainingMonthlyLimit = limitsData?.monthlyMintRemaining !== undefined && limitsData?.monthlyMintRemaining !== null
    ? parseFloat(String(limitsData.monthlyMintRemaining))
    : Math.max(0, monthlyMintLimit - monthlyMinted);

  console.log("Mint limits calculated:", {
    rawLimitsData: limitsData,
    dailyMintLimit,
    dailyMinted,
    remainingDailyLimit,
    monthlyMintLimit,
    monthlyMinted,
    remainingMonthlyLimit,
    dailyMintRemainingFromAPI: limitsData?.dailyMintRemaining,
    monthlyMintRemainingFromAPI: limitsData?.monthlyMintRemaining,
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 text-center">
          <h1 className="text-5xl font-extralight tracking-tight">
            Mint sGHS Tokens
          </h1>
          <p className="mt-2 text-base text-muted-foreground/80">
            Convert your GHS balance to sGHS tokens on the blockchain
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
                  Mint Limits
                </CardTitle>
                <CardDescription className="text-xs">
                  Your current mint limits and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Daily Limit
                      </span>
                      <Calendar className="size-4 text-muted-foreground shrink-0" />
                    </div>
                    <p className="text-lg font-light tabular-nums text-foreground wrap-break-word overflow-hidden">
                      {formatCurrency(remainingDailyLimit, {
                        currency: "GHS",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 wrap-break-word">
                      Remaining of{" "}
                      {formatCurrency(dailyMintLimit, { currency: "GHS" })}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Monthly Limit
                      </span>
                      <Calendar className="size-4 text-muted-foreground shrink-0" />
                    </div>
                    <p className="text-lg font-light tabular-nums text-foreground wrap-break-word overflow-hidden">
                      {formatCurrency(remainingMonthlyLimit, {
                        currency: "GHS",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 wrap-break-word">
                      Remaining of{" "}
                      {formatCurrency(monthlyMintLimit, { currency: "GHS" })}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="text-xs text-muted-foreground text-center pt-2">
                  <p className="font-medium mb-1">Single Transaction Limit</p>
                  <p className="text-sm wrap-break-word">
                    {formatCurrency(
                      limitsData
                        ? parseFloat(String(limitsData.singleMintLimit || "0"))
                        : 0,
                      { currency: "GHS" },
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle Card - Mint Form */}
          <div className="lg:col-span-6">
            <MintFormClient
              initialBalance={availableBalance}
              initialBalances={initialBalances}
              dailyMintRemaining={remainingDailyLimit}
              monthlyMintRemaining={remainingMonthlyLimit}
              singleMintLimit={
                limitsData
                  ? parseFloat(String(limitsData.singleMintLimit || "0"))
                  : 0
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
