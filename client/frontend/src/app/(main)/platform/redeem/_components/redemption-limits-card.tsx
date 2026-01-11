"use client";

import { useMemo } from "react";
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
import { useLimits } from "@/hooks/use-limits";
import { Skeleton } from "@/components/ui/skeleton";

export function RedemptionLimitsCard() {
  const { data: limitsData, isLoading } = useLimits();

  // Calculate remaining limits
  const dailyRedemptionLimit = limitsData ? parseFloat(limitsData.dailyRedemptionLimit || "0") : 0;
  const monthlyRedemptionLimit = limitsData ? parseFloat(limitsData.monthlyRedemptionLimit || "0") : 0;
  const dailyWithdrawn = limitsData ? parseFloat(limitsData.dailyWithdrawn || "0") : 0;
  const monthlyWithdrawn = limitsData ? parseFloat(limitsData.monthlyWithdrawn || "0") : 0;
  
  const remainingDailyLimit = useMemo(() => {
    return Math.max(0, dailyRedemptionLimit - dailyWithdrawn);
  }, [dailyRedemptionLimit, dailyWithdrawn]);

  const remainingMonthlyLimit = useMemo(() => {
    return Math.max(0, monthlyRedemptionLimit - monthlyWithdrawn);
  }, [monthlyRedemptionLimit, monthlyWithdrawn]);

  if (isLoading && !limitsData) {
    return (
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
    );
  }

  return (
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
  );
}

