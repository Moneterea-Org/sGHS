"use client";

import { Link, Wallet, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useBalances } from "@/hooks/use-balances";
import { formatCurrency } from "@/lib/utils";
import type { BalancesResponse } from "@/lib/api/balances";

interface BalanceCardsProps {
  initialData?: BalancesResponse | null;
  initialDataUpdatedAt?: number;
}

export function BalanceCards({ initialData, initialDataUpdatedAt }: BalanceCardsProps) {
  const { data } = useBalances(initialData, initialDataUpdatedAt);
  const balances = data ?? initialData;

  // Use netPlatformBalance if balance is 0 but we have platform tracked data
  // This handles cases where actualBalance might not be synced yet
  const tokenBalance = balances?.token?.balance ?? 0;
  const netPlatformBalance = balances?.token?.platformTracked?.net ?? 0;
  
  // Prefer actual balance, but fallback to net platform balance if actual is 0
  // This ensures we show the correct balance even if blockchain sync hasn't happened
  const sghsBalance = tokenBalance > 0 ? tokenBalance : (netPlatformBalance > 0 ? netPlatformBalance : 0);
  const ghsBalance = balances?.fiat?.available ?? 0;
  const pendingBalance = balances?.fiat?.pending ?? 0;
  const tokenCurrency = balances?.token?.currency ?? "sGHS";
  const hasPerChainBalances = (balances?.token?.perChain?.length ?? 0) > 0;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {/* SGHS Tokens Card */}
      <Card className="relative">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                SGHS TOKENS
              </p>
              <p className="text-3xl font-light tracking-tight">
                {formatCurrency(sghsBalance, { currency: tokenCurrency, noDecimals: true })}
              </p>
              <p className="text-xs text-muted-foreground">
                {sghsBalance.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} tokens • 1:1 with GHS
              </p>
              {hasPerChainBalances && (
                <div className="space-y-1">
                  {balances?.token.perChain?.map((chain) => (
                    <p key={chain.chainId} className="text-xs text-muted-foreground">
                      {chain.chainName}: {formatCurrency(chain.balance, { currency: tokenCurrency, noDecimals: true })}
                    </p>
                  ))}
                </div>
              )}
              {!hasPerChainBalances && sghsBalance > 0 && (
                <p className="text-xs italic text-muted-foreground">
                  No per-chain breakdown available
                </p>
              )}
            </div>
            <Link className="size-5 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      {/* GHS Fiat Wallet Card */}
      {/* <Card className="relative">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                GHS FIAT WALLET
              </p>
              <p className="text-3xl font-light tracking-tight">
                {formatCurrency(ghsBalance, { currency: "GHS", noDecimals: true })}
              </p>
              <p className="text-xs text-muted-foreground">Traditional banking</p>
            </div>
            <Wallet className="size-5 text-muted-foreground" />
          </div>
        </CardContent>
      </Card> */}

      {/* Uncleared Balance Card */}
      {/* <Card className="relative">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
          
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                UNCLEARED MINT
              </p>
              <p className="text-3xl font-light tracking-tight">
                {formatCurrency(pendingBalance, { currency: "GHS", noDecimals: true })}
              </p>
              <p className="text-xs text-muted-foreground">Pending transactions</p>
            </div>
            <Clock className="size-5 text-muted-foreground" />
          </div>
        </CardContent>
      </Card> */}
    </div>
  );
}
