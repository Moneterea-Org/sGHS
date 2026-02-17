"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UserX, AlertTriangle } from "lucide-react";

/** Mock blacklisted addresses (UI only — backend will provide). */
const MOCK_BLACKLISTED: string[] = [];

export function BlacklistCard() {
  const [address, setAddress] = useState("");
  const [blacklisted, setBlacklisted] = useState<string[]>(MOCK_BLACKLISTED);
  const [loading, setLoading] = useState<"blacklist" | "unblacklist" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleBlacklist = async () => {
    if (!address.trim()) return;
    setError(null);
    setLoading("blacklist");
    try {
      // TODO: call backend/contract — blacklist(address)
      await new Promise((r) => setTimeout(r, 600));
      setBlacklisted((prev) => (prev.includes(address) ? prev : [...prev, address]));
      setAddress("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to blacklist");
    } finally {
      setLoading(null);
    }
  };

  const handleUnblacklist = async (addr: string) => {
    setError(null);
    setLoading("unblacklist");
    try {
      // TODO: call backend/contract — unBlacklist(address)
      await new Promise((r) => setTimeout(r, 600));
      setBlacklisted((prev) => prev.filter((a) => a !== addr));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to unblacklist");
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card className="border-red-500/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Blacklist address
          <Badge variant="secondary" className="font-normal">
            Smart contract
          </Badge>
        </CardTitle>
        <CardDescription>
          Add or remove addresses from the token blacklist. Blacklisted addresses cannot transfer or receive sGHS.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="size-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex gap-2">
          <Input
            placeholder="0x…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="font-mono text-sm"
          />
          <Button
            variant="destructive"
            onClick={handleBlacklist}
            disabled={!address.trim() || loading !== null}
          >
            {loading === "blacklist" ? "Adding…" : "Blacklist"}
          </Button>
        </div>
        {blacklisted.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Blacklisted addresses</p>
            <ul className="space-y-1.5">
              {blacklisted.map((addr) => (
                <li
                  key={addr}
                  className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 font-mono text-xs"
                >
                  <span className="truncate">{addr}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-emerald-600 hover:text-emerald-700"
                    onClick={() => handleUnblacklist(addr)}
                    disabled={loading !== null}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-md border border-dashed bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
            <UserX className="size-4 shrink-0" />
            No blacklisted addresses. Add an address above to blacklist.
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Only the blacklister role can add or remove addresses. Effect is on-chain and immediate.
        </p>
      </CardContent>
    </Card>
  );
}
