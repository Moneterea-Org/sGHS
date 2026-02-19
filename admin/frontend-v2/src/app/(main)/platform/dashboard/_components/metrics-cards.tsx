"use client";

import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PlatformMetrics, OnchainChainMetrics } from "@/lib/api/dashboard";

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

interface CirculatingSupplyData {
  circulatingSupply: number;
  minted: number;
  burned: number;
  driftThresholdPercent: number;
}

function CirculatingSupplyCard({ data }: { data: CirculatingSupplyData }) {
  const { circulatingSupply, minted, burned, driftThresholdPercent } = data;
  return (
    <Card className="@container/card">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardDescription>Circulating Supply</CardDescription>
            <p className="text-xs text-muted-foreground">Net minted minus burned</p>
          </div>
          <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary">
            On-chain
          </Badge>
        </div>
        <CardTitle className="font-semibold @[250px]/card:text-3xl text-2xl tabular-nums">
          {circulatingSupply.toLocaleString("en-GH")} sGHS
        </CardTitle>
      </CardHeader>
      <CardFooter className="flex flex-row flex-wrap items-end justify-between gap-3 text-sm">
        <div className="flex flex-col gap-1.5">
          <div className="text-muted-foreground">
            Minted: <span className="font-mono font-medium text-foreground">{minted.toLocaleString("en-GH")}</span>
            {" • "}
            Burned: <span className="font-mono font-medium text-foreground">{burned.toLocaleString("en-GH")}</span>
          </div>
          <div className="text-muted-foreground">
            Drift threshold: <span className="font-mono font-medium text-foreground">{driftThresholdPercent}%</span>
          </div>
        </div>
        <div
          className="h-7 w-24 shrink-0 overflow-hidden rounded border border-border/50 bg-muted/30 [&_svg]:h-full [&_svg]:w-full"
          title="7-day supply trend"
          aria-hidden
        >
          <svg viewBox="0 0 120 26" preserveAspectRatio="none">
            <path
              d="M0,18 C16,16 26,14 38,12 C52,10 66,12 78,14 C92,16 104,12 120,9"
              fill="none"
              stroke="rgba(34,197,94,.85)"
              strokeWidth="2.2"
            />
          </svg>
        </div>
      </CardFooter>
    </Card>
  );
}

export function MetricsCards({ metrics, onchainChains }: { metrics: PlatformMetrics; onchainChains: OnchainChainMetrics[] }) {
  // Calculate aggregate circulating supply from all chains
  const circulatingSupplyData = {
    circulatingSupply: onchainChains.reduce((sum, chain) => sum + chain.stats.circulatingSupply, 0),
    minted: onchainChains.reduce((sum, chain) => sum + chain.stats.totalMinted, 0),
    burned: onchainChains.reduce((sum, chain) => sum + chain.stats.totalBurned, 0),
    driftThresholdPercent: onchainChains[0]?.stats.driftThresholdPercent ? parseFloat(onchainChains[0].stats.driftThresholdPercent) : 0.1,
  };

  return (
    <div className="grid @5xl/main:grid-cols-3 @xl/main:grid-cols-2 grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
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

      <CirculatingSupplyCard data={circulatingSupplyData} />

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
    </div>
  );
}

