"use client";

import { Search, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import type { Chain } from "@/lib/api/wallets";

interface WalletBalanceLookupCardProps {
  chains: Chain[];
}

/** Mock result shape for backend integration. Replace with API call when ready. */
interface LookupResult {
  address: string;
  chainId: string;
  chainName: string;
  balance: number;
  currency: string;
}

export function WalletBalanceLookupCard({ chains }: WalletBalanceLookupCardProps) {
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState<string>("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleLookup = async () => {
    const trimmed = address.trim();
    if (!trimmed) return;

    setSearched(true);
    setIsLoading(true);
    setResult(null);

    try {
      // TODO: Backend integration — e.g. GET /blockchain-config/wallet-balance?address=0x...&chainId=...
      // const data = await api.getWalletBalance(trimmed, chainId || undefined);
      await new Promise((r) => setTimeout(r, 600)); // Simulate network

      // Mock result for UI; backend will return real balance
      const chain = chains.find((c) => c.chainId === chainId) ?? chains[0];
      setResult({
        address: trimmed,
        chainId: chain?.chainId ?? "",
        chainName: chain?.name ?? "Unknown",
        balance: 0,
        currency: "sGHS",
      });
    } catch {
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const canSubmit = address.trim().length > 0;

  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="size-5" />
          Look up wallet balance
        </CardTitle>
        <CardDescription>
          Enter any wallet address to see its sGHS balance on a chosen network. Backend
          integration coming soon.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col space-y-4">
        <div className="space-y-2">
          <Label htmlFor="wallet-address">Wallet address</Label>
          <Input
            id="wallet-address"
            placeholder="0x..."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="font-mono text-sm"
            aria-label="Wallet address"
          />
        </div>
        {chains.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="chain-select">Network (optional)</Label>
            <Select value={chainId || undefined} onValueChange={setChainId}>
              <SelectTrigger id="chain-select">
                <SelectValue placeholder="All networks / default" />
              </SelectTrigger>
              <SelectContent>
                {chains.map((c) => (
                  <SelectItem key={c.chainId} value={c.chainId}>
                    {c.name}
                    {c.isTestnet ? " (Testnet)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <Button
          className="w-full gap-2"
          onClick={handleLookup}
          disabled={!canSubmit || isLoading}
          aria-label="Look up balance"
        >
          <Search className="size-4" />
          {isLoading ? "Looking up…" : "Look up balance"}
        </Button>

        {searched && (
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Result</p>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : result ? (
              <div className="space-y-1">
                <p className="font-mono text-xs text-muted-foreground break-all">
                  {result.address}
                </p>
                <p className="text-2xl font-semibold tabular-nums">
                  {formatCurrency(result.balance, { currency: result.currency })}
                </p>
                <p className="text-xs text-muted-foreground">
                  on {result.chainName}
                </p>
                <p className="text-xs italic text-muted-foreground mt-2">
                  Backend integration pending — balance will be fetched on-chain when ready.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Could not fetch balance. Try again after backend integration.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
