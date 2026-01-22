"use client";

import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlatformMetrics } from "@/lib/api/dashboard";

function formatCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `₵${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `₵${(value / 1_000).toFixed(1)}K`;
  }
  return `₵${value.toFixed(0)}`;
}

function formatChange(change: number): string {
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(1)}%`;
}

function ChangeIndicator({ change }: { change: number }) {
  if (change > 0) {
    return (
      <div className="flex items-center gap-1 text-green-600">
        <TrendingUp className="size-4" />
        <span className="text-sm font-medium">{formatChange(change)}</span>
      </div>
    );
  }
  if (change < 0) {
    return (
      <div className="flex items-center gap-1 text-red-600">
        <TrendingDown className="size-4" />
        <span className="text-sm font-medium">{formatChange(change)}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 text-muted-foreground">
      <Minus className="size-4" />
      <span className="text-sm font-medium">{formatChange(change)}</span>
    </div>
  );
}

export function MetricsCards({ metrics }: { metrics: PlatformMetrics }) {
  return (
    <div className="grid @5xl/main:grid-cols-4 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Reserve Value</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {formatCurrency(metrics.totalReserveValue)}
          </CardTitle>
          <CardAction>
            <ChangeIndicator change={metrics.reserveChange} />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            <TrendingUp className="text-muted-foreground size-4" />
            Reserves growing steadily
          </div>
          <div className="text-muted-foreground">Backing sGHS tokens 1:1</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Active Users</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {metrics.activeUsers}
          </CardTitle>
          <CardAction>
            <ChangeIndicator change={metrics.userChange} />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            <TrendingUp className="text-muted-foreground size-4" />
            Strong user adoption
          </div>
          <div className="text-muted-foreground">KYC verified users</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Daily Transactions</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {metrics.dailyTransactions}
          </CardTitle>
          <CardAction>
            <ChangeIndicator change={metrics.transactionChange} />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            <TrendingUp className="text-muted-foreground size-4" />
            Transaction volume increasing
          </div>
          <div className="text-muted-foreground">AML monitoring active</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Compliance Score</CardDescription>
          <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
            {metrics.complianceScore.toFixed(1)}%
          </CardTitle>
          <CardAction>
            <ChangeIndicator change={metrics.complianceChange} />
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            <TrendingUp className="text-muted-foreground size-4" />
            Compliance needs attention
          </div>
          <div className="text-muted-foreground">BoG requirements met</div>
        </CardFooter>
      </Card>
    </div>
  );
}

