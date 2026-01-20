"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Plus, X } from "lucide-react";
import { useAuthPolicy } from "@/hooks/use-auth-policy";
import { useUpdateAuthPolicy } from "@/hooks/use-auth-policy-actions";
import type { SecurityPolicyType } from "@/lib/api/auth-policy";

interface ProxiesVpnProps {
  policyType: SecurityPolicyType;
}

export function ProxiesVpn({ policyType }: ProxiesVpnProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [vpnCheckEnabled, setVpnCheckEnabled] = useState(false);
  const [trustedProxies, setTrustedProxies] = useState<string[]>([]);
  const [newProxy, setNewProxy] = useState("");

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setVpnCheckEnabled(policy.vpnCheckEnabled ?? false);
      setTrustedProxies(policy.trustedProxies ?? []);
    }
  }, [policy]);

  const handleAddProxy = () => {
    const trimmedProxy = newProxy.trim();
    if (trimmedProxy && !trustedProxies.includes(trimmedProxy)) {
      setTrustedProxies([...trustedProxies, trimmedProxy]);
      setNewProxy("");
    }
  };

  const handleRemoveProxy = (proxyToRemove: string) => {
    setTrustedProxies(trustedProxies.filter((proxy) => proxy !== proxyToRemove));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        vpnCheckEnabled,
        trustedProxies,
      },
    );
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddProxy();
    }
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Proxies & VPN</h2>
          <p className="text-muted-foreground text-sm">Configure proxy and VPN detection and restrictions for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-10 w-32" />
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Proxies & VPN</h2>
          <p className="text-muted-foreground text-sm">Configure proxy and VPN detection and restrictions for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load proxy and VPN settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Proxies & VPN</h2>
        <p className="text-muted-foreground text-sm">Configure proxy and VPN detection and restrictions for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Proxy & VPN Detection</CardTitle>
            <CardDescription>Manage proxy and VPN detection settings for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="detect-vpn" className="text-base font-medium">
                  Detect and log logins from VPN services
                </Label>
                <p className="text-muted-foreground text-sm">
                  Monitor and log authentication attempts from known VPN and proxy services
                </p>
              </div>
              <Switch
                id="detect-vpn"
                checked={vpnCheckEnabled}
                onCheckedChange={setVpnCheckEnabled}
                disabled={isSubmitting}
              />
            </div>

            <div className="border-t pt-6 space-y-4">
              <div>
                <Label htmlFor="trusted-proxy" className="text-sm font-medium">
                  Trusted Proxies
                </Label>
                <p className="text-muted-foreground text-xs mb-2">
                  IP addresses of trusted proxies or load balancers (e.g., 127.0.0.1)
                </p>
                <div className="flex gap-2">
                  <Input
                    id="trusted-proxy"
                    type="text"
                    placeholder="127.0.0.1"
                    value={newProxy}
                    onChange={(e) => setNewProxy(e.target.value)}
                    onKeyPress={handleKeyPress}
                    disabled={isSubmitting}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddProxy}
                    disabled={isSubmitting || !newProxy.trim()}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </div>

              {trustedProxies.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Trusted Proxy IPs</Label>
                  <div className="flex flex-wrap gap-2">
                    {trustedProxies.map((proxy) => (
                      <Badge
                        key={proxy}
                        variant="secondary"
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm"
                      >
                        <span>{proxy}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProxy(proxy)}
                          disabled={isSubmitting}
                          className="ml-1 rounded-full hover:bg-destructive/20 p-0.5 transition-colors"
                          aria-label={`Remove ${proxy}`}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {trustedProxies.length === 0 && (
                <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                  No trusted proxies added. Add IP addresses above.
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex justify-end border-t pt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Settings"
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}

