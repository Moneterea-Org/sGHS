"use client";

import { useState } from "react";
import { Wallet2, Coins, ChevronDown, ChevronUp, Network } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useBalances } from "@/hooks/use-balances";
import { useFullStats } from "@/hooks/use-user-stats";
import type { UserBalances } from "@/services/balances.service";
import type { ApiStatsResponse } from "@/services/user-stats.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface BalanceOverviewClientProps {
  initialFiatBalance: string;
  initialSGHSBalance: string;
  initialBalances?: UserBalances;
  initialStats?: ApiStatsResponse | null;
}

export function BalanceOverviewClient({ 
  initialFiatBalance, 
  initialSGHSBalance,
  initialBalances,
  initialStats,
}: BalanceOverviewClientProps) {
  const [isPerChainOpen, setIsPerChainOpen] = useState(false);
  
  // Use React Query for real-time balance updates
  const { data: balances } = useBalances(initialBalances);
  const { data: stats } = useFullStats(initialStats ?? undefined);
  
  // Prioritize stats data (more accurate), then fall back to balances, then initial values
  const sGHSBalance = stats?.token?.currentBalance ?? 
                      balances?.token?.balance ?? 
                      (parseFloat(initialSGHSBalance) || 0);
  const GHSBalance = stats?.fiat?.currentBalance ?? 
                     balances?.fiat?.available ?? 
                     (parseFloat(initialFiatBalance) || 0);
  const totalValue = sGHSBalance + GHSBalance;

  // Get per-chain balances
  const perChainBalances = balances?.token?.perChain ?? [];

  return (
    <section className="space-y-12">
      {/* Total Balance - Hero */}
      <div className="space-y-3 border-b border-border/50 pb-12">
        <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
          Total Portfolio Value
        </p>
        <h2 className="text-7xl font-extralight tracking-[-0.02em] tabular-nums leading-none">
          {formatCurrency(totalValue, { currency: "GHS" })}
        </h2>
      </div>

      {/* Wallet Balances */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
        {/* sGHS Token Balance */}
        <div className="group relative">
          <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-primary/20 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <div className="relative rounded-2xl border border-border/50 bg-card p-10 transition-all duration-300 group-hover:border-primary/30">
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
                    sGHS Tokens
                  </p>
                  <div className="mt-4">
                    <p className="text-5xl font-extralight tracking-[-0.02em] tabular-nums leading-none text-primary">
                      {formatCurrency(sGHSBalance, { currency: "sGHS" })}
                    </p>
                  </div>
                </div>
                <div className="rounded-full border border-border/50 bg-background p-3 transition-transform duration-300 group-hover:scale-110">
                  <Coins className="h-5 w-5 text-primary/80" />
                </div>
              </div>
              <div className="pt-4 border-t border-border/30 space-y-3">
                <p className="text-xs text-muted-foreground/70">
                  {sGHSBalance.toLocaleString()} tokens • 1:1 with GHS
                </p>
                
                {/* Per-Chain Breakdown */}
                {perChainBalances.length > 0 ? (
                  <div className="space-y-2">
                    <Collapsible open={isPerChainOpen} onOpenChange={setIsPerChainOpen}>
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between text-xs h-auto py-2 px-3 hover:bg-muted/50 border border-border/50 rounded-lg"
                        >
                          <span className="flex items-center gap-2">
                            <Network className="h-4 w-4 text-primary" />
                            <span className="font-medium">View by Chain</span>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {perChainBalances.length}
                            </Badge>
                          </span>
                          {isPerChainOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pt-3 space-y-2 animate-in slide-in-from-top-2">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1">
                          Balance by Network
                        </div>
                        {perChainBalances.map((chain) => (
                          <div
                            key={chain.chainId}
                            className="flex items-center justify-between rounded-lg bg-muted/40 border border-border/30 px-4 py-3 hover:bg-muted/60 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary font-semibold text-xs">
                                {chain.chainName.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-semibold text-sm text-foreground block">
                                  {chain.chainName}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  Chain ID: {chain.chainId}
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="tabular-nums font-bold text-sm text-primary block">
                                {formatCurrency(chain.balance, { currency: "sGHS" })}
                              </span>
                              {chain.balance > 0 && (
                                <span className="text-[10px] text-muted-foreground">
                                  {((chain.balance / sGHSBalance) * 100).toFixed(1)}% of total
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                        <div className="pt-2 border-t border-border/30">
                          <div className="flex items-center justify-between px-1 text-xs">
                            <span className="font-medium text-muted-foreground">Total</span>
                            <span className="tabular-nums font-bold text-primary">
                              {formatCurrency(
                                perChainBalances.reduce((sum, chain) => sum + chain.balance, 0),
                                { currency: "sGHS" }
                              )}
                            </span>
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground/60 italic">
                    No per-chain balances available
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* GHS Fiat Balance */}
        <div className="group relative">
          <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-secondary/20 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <div className="relative rounded-2xl border border-border/50 bg-card p-10 transition-all duration-300 group-hover:border-secondary/30">
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
                    GHS Fiat Wallet
                  </p>
                  <div className="mt-4">
                    <p className="text-5xl font-extralight tracking-[-0.02em] tabular-nums leading-none">
                      {formatCurrency(GHSBalance, { currency: "GHS" })}
                    </p>
                  </div>
                </div>
                <div className="rounded-full border border-border/50 bg-background p-3 transition-transform duration-300 group-hover:scale-110">
                  <Wallet2 className="h-5 w-5 text-muted-foreground/70" />
                </div>
              </div>
              <div className="pt-4 border-t border-border/30">
                <p className="text-xs text-muted-foreground/70">
                  Traditional banking
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

