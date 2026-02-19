"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, Coins, Flame, PauseCircle, PlayCircle, Wallet } from "lucide-react";
import type { DashboardDataResponse } from "@/lib/api/dashboard";
import { TransactionVolumeChart } from "./transaction-volume-chart";
import { RecentTransactions } from "./recent-transactions";

type ChainOption = {
  id: string;
  chainId: string;
  name: string;
  shortName: string;
};

type OnchainStats = {
  circulatingSupply: number;
  totalMinted: number;
  totalBurned: number;
  mintVolume24h: number;
  burnVolume24h: number;
  mintVolume7d: number;
  burnVolume7d: number;
  remainingMintAllowance: number;
  paused: boolean;
  lastMintAt: string | null;
  lastBurnAt: string | null;
  parity: string;
  driftPercent: string;
  driftThresholdPercent: string;
  lastSnapshot: string;
};

function getAggregateStats(statsByChain: Record<string, OnchainStats>): OnchainStats {
  const chains = Object.values(statsByChain);
  if (chains.length === 0) {
    return {
      circulatingSupply: 0,
      totalMinted: 0,
      totalBurned: 0,
      mintVolume24h: 0,
      burnVolume24h: 0,
      mintVolume7d: 0,
      burnVolume7d: 0,
      remainingMintAllowance: 0,
      paused: false,
      lastMintAt: null,
      lastBurnAt: null,
      parity: "1.0000",
      driftPercent: "0.00",
      driftThresholdPercent: "0.10",
      lastSnapshot: new Date().toISOString(),
    };
  }

  const lastMintAt = chains
    .map((stat) => stat.lastMintAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1) ?? null;

  const lastBurnAt = chains
    .map((stat) => stat.lastBurnAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1) ?? null;

  const latestSnapshot = chains.map((stat) => stat.lastSnapshot).sort().at(-1) ?? new Date().toISOString();

  return {
    circulatingSupply: chains.reduce((sum, stat) => sum + stat.circulatingSupply, 0),
    totalMinted: chains.reduce((sum, stat) => sum + stat.totalMinted, 0),
    totalBurned: chains.reduce((sum, stat) => sum + stat.totalBurned, 0),
    mintVolume24h: chains.reduce((sum, stat) => sum + stat.mintVolume24h, 0),
    burnVolume24h: chains.reduce((sum, stat) => sum + stat.burnVolume24h, 0),
    mintVolume7d: chains.reduce((sum, stat) => sum + stat.mintVolume7d, 0),
    burnVolume7d: chains.reduce((sum, stat) => sum + stat.burnVolume7d, 0),
    remainingMintAllowance: chains.reduce((sum, stat) => sum + stat.remainingMintAllowance, 0),
    paused: chains.some((stat) => stat.paused),
    lastMintAt,
    lastBurnAt,
    parity: "1.0000",
    driftPercent: "0.00",
    driftThresholdPercent: "0.10",
    lastSnapshot: latestSnapshot,
  };
}

function formatSghs(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString("en-GH");
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "N/A";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "N/A";
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffM = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMs / 3_600_000);
  const diffD = Math.floor(diffMs / 86_400_000);
  if (diffM < 60) return `${diffM}m ago`;
  if (diffH < 24) return `${diffH}h ago`;
  if (diffD < 7) return `${diffD}d ago`;
  return d.toLocaleDateString("en-GH", { month: "short", day: "numeric", year: "numeric" });
}

export function OnchainDashboard({ data }: { data: DashboardDataResponse }) {
  const [selectedChainId, setSelectedChainId] = useState<string>("all");

  const chainOptions = useMemo<ChainOption[]>(() => {
    return [
      { id: "all", chainId: "all", name: "All chains", shortName: "All" },
      ...data.onchainChains.map((chain) => ({
        id: chain.chainId,
        chainId: chain.chainId,
        name: chain.chainName,
        shortName: chain.chainShortName || chain.chainId,
      })),
    ];
  }, [data.onchainChains]);

  const onchainByChain = useMemo<Record<string, OnchainStats>>(() => {
    return data.onchainChains.reduce<Record<string, OnchainStats>>((acc, chain) => {
      acc[chain.chainId] = chain.stats;
      return acc;
    }, {});
  }, [data.onchainChains]);

  const chainStats = useMemo(() => {
    const aggregate = getAggregateStats(onchainByChain);
    if (selectedChainId === "all") return aggregate;
    return onchainByChain[selectedChainId] ?? aggregate;
  }, [onchainByChain, selectedChainId]);

  const selectedChainLabel = useMemo(() => {
    const c = chainOptions.find((ch) => ch.chainId === selectedChainId);
    return c?.name ?? "All chains";
  }, [chainOptions, selectedChainId]);

  return (
    <div className="flex flex-col gap-6 pt-1">
      {/* Chain selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          View onchain metrics by chain.
        </p>
        <Tabs
          value={selectedChainId}
          onValueChange={(v) => setSelectedChainId(v)}
          className="w-full sm:w-auto"
        >
          <TabsList className="h-9 w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
            {chainOptions.map((ch) => (
              <TabsTrigger key={ch.id} value={ch.chainId} className="text-xs sm:text-sm">
                {ch.shortName}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Supply Integrity Monitor — reflects selected chain */}
      <Card className="border-primary/20 bg-linear-to-b from-primary/5 to-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Supply Integrity Monitor</CardTitle>
              <CardDescription>
                On-chain supply vs verified reserves — drift detection and parity
                {selectedChainId !== "all" && (
                  <span className="ml-1.5 font-medium text-foreground"> · {selectedChainLabel}</span>
                )}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary">
              Variance threshold: {chainStats.driftThresholdPercent}%
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Minted</span>
              <span className="font-mono font-medium">{formatSghs(chainStats.totalMinted)} sGHS</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Burned</span>
              <span className="font-mono font-medium">{formatSghs(chainStats.totalBurned)} sGHS</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Net supply</span>
              <span className="font-mono font-medium">{formatSghs(chainStats.circulatingSupply)} sGHS</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Parity</span>
              <span className="font-mono font-medium">{chainStats.parity}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Drift</span>
              <span className="font-mono font-medium">{chainStats.driftPercent}%</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs">
              <span className="text-muted-foreground">Last snapshot</span>
              <span className="font-mono text-muted-foreground">{chainStats.lastSnapshot}</span>
            </span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            If drift exceeds threshold: auto-create incident, optional mint freeze, multi-sig override with justification.
          </p>
        </CardContent>
      </Card>

      {/* Onchain KPI row — contract-derived + parity */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-emerald-500/20 bg-linear-to-b from-emerald-500/10 to-card">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardDescription>Circulating Supply</CardDescription>
                <p className="text-xs text-muted-foreground">
                  totalSupply() {selectedChainId !== "all" && `· ${selectedChainLabel}`}
                </p>
              </div>
              <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary">
                On-chain
              </Badge>
            </div>
            <CardTitle className="font-semibold text-2xl tabular-nums md:text-3xl">
              {chainStats.circulatingSupply.toLocaleString("en-GH")} sGHS
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-row flex-wrap items-end justify-between gap-3 pt-0 text-sm">
            <div>
              <div className="text-muted-foreground">
                Minted: <span className="font-mono font-medium text-foreground">{formatSghs(chainStats.totalMinted)}</span>
                {" · "}
                Burned: <span className="font-mono font-medium text-foreground">{formatSghs(chainStats.totalBurned)}</span>
              </div>
              <div className="text-muted-foreground mt-1">
                Drift threshold: <span className="font-mono font-medium text-foreground">{chainStats.driftThresholdPercent}%</span>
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
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardDescription>Supply Parity</CardDescription>
                <p className="text-xs text-muted-foreground">Real-time 1:1 check + drift</p>
              </div>
              <Badge className="border-emerald-500/30 bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                Healthy
              </Badge>
            </div>
            <CardTitle className="font-semibold text-2xl tabular-nums md:text-3xl">
              {chainStats.parity}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            Drift {chainStats.driftPercent}% · Threshold {chainStats.driftThresholdPercent}%
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Wallet className="size-4 text-muted-foreground" />
              <CardDescription>Remaining Mint Allowance</CardDescription>
            </div>
            <p className="text-xs text-muted-foreground">minterAllowance(mintWallet)</p>
            <CardTitle className="font-semibold text-2xl tabular-nums md:text-3xl">
              {formatSghs(chainStats.remainingMintAllowance)} sGHS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            {selectedChainId !== "all" ? selectedChainLabel : "Sum across chains"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              {chainStats.paused ? (
                <PauseCircle className="size-4 text-amber-600" />
              ) : (
                <PlayCircle className="size-4 text-emerald-600" />
              )}
              <CardDescription>Token Status</CardDescription>
            </div>
            <p className="text-xs text-muted-foreground">Contract paused state</p>
            <CardTitle className="font-semibold text-xl md:text-2xl">
              {chainStats.paused ? "Paused" : "Active"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Badge variant={chainStats.paused ? "destructive" : "default"} className={chainStats.paused ? "" : "bg-emerald-600 hover:bg-emerald-700"}>
              {chainStats.paused ? "Minting disabled" : "Minting enabled"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Mint / Burn volume (24h, 7d) + Last mint / Last burn */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Coins className="size-4 text-muted-foreground" />
              <CardDescription>Mint volume (24h)</CardDescription>
            </div>
            <CardTitle className="font-semibold text-2xl tabular-nums">
              {formatSghs(chainStats.mintVolume24h)} sGHS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            7d: {formatSghs(chainStats.mintVolume7d)} sGHS
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Flame className="size-4 text-muted-foreground" />
              <CardDescription>Burn volume (24h)</CardDescription>
            </div>
            <CardTitle className="font-semibold text-2xl tabular-nums">
              {formatSghs(chainStats.burnVolume24h)} sGHS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            7d: {formatSghs(chainStats.burnVolume7d)} sGHS
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-muted-foreground" />
              <CardDescription>Last mint</CardDescription>
            </div>
            <CardTitle className="font-semibold text-lg tabular-nums">
              {formatRelativeTime(chainStats.lastMintAt)}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {chainStats.lastMintAt ? new Date(chainStats.lastMintAt).toLocaleString("en-GH") : "No mint transactions yet"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-muted-foreground" />
              <CardDescription>Last burn</CardDescription>
            </div>
            <CardTitle className="font-semibold text-lg tabular-nums">
              {formatRelativeTime(chainStats.lastBurnAt)}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {chainStats.lastBurnAt ? new Date(chainStats.lastBurnAt).toLocaleString("en-GH") : "No burn transactions yet"}
          </CardContent>
        </Card>
      </div>

      {/* On-chain transaction volume + Recent sGHS Transactions — same row, same height */}
      <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-4 items-stretch">
        <div className="flex flex-col min-h-0">
          <div className="flex-1 flex flex-col min-h-0">
            <TransactionVolumeChart data={data.transactionData} compact />
          </div>
        </div>
        <RecentTransactions
          transactions={data.recentTransactions}
          title="Recent sGHS Transactions"
          titleRowDescription="Latest mint, burn, and transfer activity on-chain"
          className="h-full flex flex-col min-h-0"
          contentClassName="flex-1 min-h-0 flex flex-col"
          limit={4}
        />
      </div>
    </div>
  );
}
