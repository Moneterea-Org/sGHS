"use client";

import { Wallet2, Coins } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export function BalanceOverview() {
  // TODO: Fetch actual balances from API
  const sGHSBalance = 13100.06;
  const GHSBalance = 8500.50;
  const totalValue = sGHSBalance + GHSBalance;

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
              <div className="pt-4 border-t border-border/30">
                <p className="text-xs text-muted-foreground/70">
                  {sGHSBalance.toLocaleString()} tokens • 1:1 with GHS
                </p>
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
