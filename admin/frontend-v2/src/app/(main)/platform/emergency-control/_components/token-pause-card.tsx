"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PauseCircle, PlayCircle, AlertTriangle } from "lucide-react";

/** Mock chains (UI only — backend will provide). */
const CHAINS = [
  { chainId: "84532", name: "Base Sepolia" },
  { chainId: "421614", name: "Arbitrum Sepolia" },
];

/** Mock paused state per chain (UI only). */
const MOCK_PAUSED: Record<string, boolean> = {
  "84532": false,
  "421614": false,
};

export function TokenPauseCard() {
  const [selectedChainId, setSelectedChainId] = useState<string>(CHAINS[0].chainId);
  const [paused, setPaused] = useState<Record<string, boolean>>(MOCK_PAUSED);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isPaused = paused[selectedChainId] ?? false;
  const chainName = CHAINS.find((c) => c.chainId === selectedChainId)?.name ?? selectedChainId;

  const handlePause = async () => {
    setError(null);
    setLoading("pause");
    try {
      // TODO: call backend/contract — pause()
      await new Promise((r) => setTimeout(r, 800));
      setPaused((prev) => ({ ...prev, [selectedChainId]: true }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to pause");
    } finally {
      setLoading(null);
    }
  };

  const handleUnpause = async () => {
    setError(null);
    setLoading("unpause");
    try {
      // TODO: call backend/contract — unpause()
      await new Promise((r) => setTimeout(r, 800));
      setPaused((prev) => ({ ...prev, [selectedChainId]: false }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to unpause");
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card className="border-amber-500/20">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              Token pause
              <Badge variant="secondary" className="font-normal">
                Smart contract
              </Badge>
            </CardTitle>
            <CardDescription>
              Pause or unpause the sGHS token on a chain. When paused, transfers and minting are disabled.
            </CardDescription>
          </div>
          <Select value={selectedChainId} onValueChange={setSelectedChainId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select chain" />
            </SelectTrigger>
            <SelectContent>
              {CHAINS.map((ch) => (
                <SelectItem key={ch.chainId} value={ch.chainId}>
                  {ch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="size-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            {isPaused ? (
              <Badge variant="destructive" className="gap-1">
                <PauseCircle className="size-3.5" />
                Paused
              </Badge>
            ) : (
              <Badge className="gap-1 bg-emerald-600 hover:bg-emerald-700">
                <PlayCircle className="size-3.5" />
                Active
              </Badge>
            )}
            <span className="text-sm text-muted-foreground">{chainName}</span>
          </div>
          <div className="flex gap-2">
            {isPaused ? (
              <Button
                onClick={handleUnpause}
                disabled={loading !== null}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {loading === "unpause" ? "Unpausing…" : "Unpause token"}
              </Button>
            ) : (
              <Button
                variant="destructive"
                onClick={handlePause}
                disabled={loading !== null}
              >
                {loading === "pause" ? "Pausing…" : "Pause token"}
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Only the pauser role can call pause/unpause. Changes take effect on-chain immediately.
        </p>
      </CardContent>
    </Card>
  );
}
