"use client";

import { useMemo } from "react";
import { CheckCircle2, DollarSign, Shield, TrendingUp, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { TierLimit } from "@/lib/api/tier-limits";

interface SectionCardsProps {
  tierLimits: TierLimit[];
}

const formatAmount = (value: number | string): number => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? 0 : num;
};

export function SectionCards({ tierLimits }: SectionCardsProps) {
  const stats = useMemo(() => {
    const total = tierLimits.length;

    // Calculate averages
    const avgSingleMint = tierLimits.reduce((sum, t) => sum + formatAmount(t.singleMint), 0) / total || 0;
    const avgDailyMint = tierLimits.reduce((sum, t) => sum + formatAmount(t.dailyMint), 0) / total || 0;
    const avgMonthlyMint = tierLimits.reduce((sum, t) => sum + formatAmount(t.monthlyMint), 0) / total || 0;
    const avgSingleRedemption = tierLimits.reduce((sum, t) => sum + formatAmount(t.singleRedemption), 0) / total || 0;

    // Find highest tier (by tier number)
    const sortedTiers = [...tierLimits].sort((a, b) => {
      const tierA = parseInt(a.tier.replace("TIER_", ""));
      const tierB = parseInt(b.tier.replace("TIER_", ""));
      return tierB - tierA; // Highest first
    });
    const highestTier = sortedTiers[0];

    // Count tiers with non-zero limits (configured tiers)
    const configuredTiers = tierLimits.filter((t) => {
      const singleMint = formatAmount(t.singleMint);
      const dailyMint = formatAmount(t.dailyMint);
      const monthlyMint = formatAmount(t.monthlyMint);
      return singleMint > 0 || dailyMint > 0 || monthlyMint > 0;
    }).length;

    return {
      total,
      configuredTiers,
      avgSingleMint,
      avgDailyMint,
      avgMonthlyMint,
      avgSingleRedemption,
      highestTier,
    };
  }, [tierLimits]);

  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Tiers</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.total}
          </CardTitle>
          <CardAction>
            <Shield className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">All KYC tiers</div>
          <div className="text-muted-foreground">{stats.configuredTiers} configured</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Configured Tiers</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.configuredTiers}
          </CardTitle>
          <CardAction>
            {stats.highestTier ? (
              <Badge variant="outline">
                <CheckCircle2 className="size-3" />
                {stats.highestTier.tier.replace("TIER_", "Tier ")}
              </Badge>
            ) : (
              <Badge variant="secondary">
                <XCircle className="size-3" />
                None
              </Badge>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {stats.highestTier ? `Highest: ${stats.highestTier.tier.replace("TIER_", "Tier ")}` : "No tiers configured"}
          </div>
          <div className="text-muted-foreground">Tiers with limits configured</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Avg Single Mint</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.avgSingleMint.toFixed(2)} GHS
          </CardTitle>
          <CardAction>
            <DollarSign className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Across all tiers</div>
          <div className="text-muted-foreground">Average single mint limit</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Avg Daily Mint</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {stats.avgDailyMint.toFixed(2)} GHS
          </CardTitle>
          <CardAction>
            <TrendingUp className="text-muted-foreground size-4" />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">Across all tiers</div>
          <div className="text-muted-foreground">Average daily mint limit</div>
        </CardFooter>
      </Card>
    </div>
  );
}
