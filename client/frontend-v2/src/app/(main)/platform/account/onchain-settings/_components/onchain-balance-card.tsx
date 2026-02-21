"use client";

import { RefreshCw, ExternalLink, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBalances } from "@/hooks/use-balances";
import { formatCurrency } from "@/lib/utils";
import type { BalancesResponse, TokenBalancePerChain } from "@/lib/api/balances";

interface OnchainBalanceCardProps {
  initialData?: BalancesResponse | null;
  initialDataUpdatedAt?: number;
  /** Optional map of chainId -> blockExplorer URL for explorer links */
  chainExplorerMap?: Record<string, string>;
}

function ChainRow({
  chain,
  explorerUrl,
}: {
  chain: TokenBalancePerChain;
  explorerUrl?: string | null;
}) {
  const hasExternal = chain.externalActivity?.detected;

  return (
    <div className="flex items-center justify-between border-b border-border/50 py-3 last:border-0">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="font-medium">{chain.chainName}</span>
          {hasExternal && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex text-amber-600 dark:text-amber-500">
                    <AlertCircle className="size-3.5" aria-label="External activity" />
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{chain.externalActivity?.explanation ?? "Activity outside platform"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {chain.lastSynced && (
          <span className="text-xs text-muted-foreground">
            Synced {new Date(chain.lastSynced).toLocaleString()}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="tabular-nums font-medium">
          {formatCurrency(chain.balance, { currency: "sGHS" })}
        </span>
        {explorerUrl && (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground"
            aria-label={`Open ${chain.chainName} block explorer`}
          >
            <ExternalLink className="size-4" />
          </a>
        )}
      </div>
    </div>
  );
}

export function OnchainBalanceCard({
  initialData,
  initialDataUpdatedAt,
  chainExplorerMap,
}: OnchainBalanceCardProps) {
  const { data, isLoading, isFetching, refetch } = useBalances(
    initialData,
    initialDataUpdatedAt
  );
  const balances = data ?? initialData;
  const perChain = balances?.token?.perChain ?? [];
  const total = balances?.token?.balance ?? 0;
  const currency = balances?.token?.currency ?? "sGHS";

  if (isLoading && !initialData) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle>On-chain balance</CardTitle>
          <CardDescription>
            Your sGHS token balance by network. Data is synced from the blockchain.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => void refetch()}
          disabled={isFetching}
          aria-label="Refresh balance"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Total (all networks)</span>
          <span className="text-xl font-semibold tabular-nums">
            {formatCurrency(total, { currency })}
          </span>
        </div>
        {perChain.length > 0 ? (
          <div className="space-y-0">
            {perChain.map((chain) => (
              <ChainRow
                key={chain.chainId}
                chain={chain}
                explorerUrl={chainExplorerMap?.[chain.chainId]}
              />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            No per-network balance data yet. Link a wallet and use the platform to see balances by
            chain.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
