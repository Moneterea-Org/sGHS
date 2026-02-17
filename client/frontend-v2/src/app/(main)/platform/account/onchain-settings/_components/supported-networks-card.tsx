"use client";

import { ExternalLink, Network } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveChains } from "@/hooks/use-active-chains";
import type { Chain } from "@/lib/api/wallets";

interface SupportedNetworksCardProps {
  initialData?: Chain[];
}

export function SupportedNetworksCard({ initialData }: SupportedNetworksCardProps) {
  const { data: chains = [], isLoading } = useActiveChains(initialData);

  if (isLoading && !initialData?.length) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Network className="size-5" />
          Supported networks
        </CardTitle>
        <CardDescription>
          Blockchain networks where sGHS is available. You can hold and transfer sGHS on any of
          these.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {chains.length > 0 ? (
          <ul className="space-y-2">
            {chains.map((chain) => (
              <li
                key={chain.chainId}
                className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{chain.name}</span>
                  {chain.shortName && (
                    <span className="text-muted-foreground text-sm">({chain.shortName})</span>
                  )}
                  {chain.isTestnet && (
                    <Badge variant="secondary" className="text-xs">
                      Testnet
                    </Badge>
                  )}
                </div>
                {(chain.blockExplorer ?? chain.explorerUrl) && (
                  <a
                    href={(chain.blockExplorer ?? chain.explorerUrl) as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label={`Open ${chain.name} explorer`}
                  >
                    <ExternalLink className="size-4" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">No active networks configured.</p>
        )}
      </CardContent>
    </Card>
  );
}
