"use client";

import { Check, Copy, Send } from "lucide-react";
import { useState, useCallback } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBurnAddresses } from "@/hooks/use-burn-addresses";
import type { BurnAddress } from "@/lib/api/blockchain-config";

interface BurnAddressesCardProps {
  initialData?: BurnAddress[];
}

function copyToClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return Promise.reject(new Error("Clipboard not available"));
}

function AddressRow({ address }: { address: BurnAddress }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await copyToClipboard(address.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }, [address.address]);

  return (
    <div className="rounded-lg border border-border/50 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{address.chainName}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-muted-foreground"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="size-3.5 text-green-600" />
          ) : (
            <Copy className="size-3.5" />
          )}
          <span className="text-xs">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
      <p className="font-mono text-xs break-all text-muted-foreground">{address.address}</p>
      {address.instructions?.length > 0 && (
        <ul className="text-muted-foreground text-xs space-y-0.5 mt-2">
          {address.instructions.slice(0, 2).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BurnAddressesCard({ initialData }: BurnAddressesCardProps) {
  const { data: addresses = [], isLoading } = useBurnAddresses(initialData);

  if (isLoading && !initialData?.length) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-80" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="size-5" />
          Redemption (burn) addresses
        </CardTitle>
        <CardDescription>
          Send sGHS from your wallet to the address for your chosen network to redeem and
          receive GHS in your fiat account. Only send sGHS; do not send other tokens.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {addresses.length > 0 ? (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <AddressRow key={`${addr.chainId}-${addr.address}`} address={addr} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            No burn addresses available. Redemption may not be enabled yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
