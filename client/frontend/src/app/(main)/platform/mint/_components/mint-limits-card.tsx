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

export function MintLimitsCard() {
  const { data: limitsData, isLoading } = useLimits();

  // Calculate remaining limits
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
  const remainingDailyLimit = useMemo(() => {
    if (limitsData?.dailyMintRemaining !== undefined && limitsData?.dailyMintRemaining !== null) {
      return parseFloat(String(limitsData.dailyMintRemaining));
    }
    return Math.max(0, dailyMintLimit - dailyMinted);
  }, [limitsData, dailyMintLimit, dailyMinted]);

  const remainingMonthlyLimit = useMemo(() => {
    if (limitsData?.monthlyMintRemaining !== undefined && limitsData?.monthlyMintRemaining !== null) {
      return parseFloat(String(limitsData.monthlyMintRemaining));
    }
    return Math.max(0, monthlyMintLimit - monthlyMinted);
  }, [limitsData, monthlyMintLimit, monthlyMinted]);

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
  );
}

