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

interface IpRestrictionsProps {
  policyType: SecurityPolicyType;
}

export function IpRestrictions({ policyType }: IpRestrictionsProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [ipWhitelistEnabled, setIpWhitelistEnabled] = useState(false);
  const [allowedIPs, setAllowedIPs] = useState<string[]>([]);
  const [newIp, setNewIp] = useState("");

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setIpWhitelistEnabled(policy.ipWhitelistEnabled ?? false);
      setAllowedIPs(policy.allowedIPs ?? []);
    }
  }, [policy]);

  const handleAddIp = () => {
    const trimmedIp = newIp.trim();
    if (trimmedIp && !allowedIPs.includes(trimmedIp)) {
      setAllowedIPs([...allowedIPs, trimmedIp]);
      setNewIp("");
    }
  };

  const handleRemoveIp = (ipToRemove: string) => {
    setAllowedIPs(allowedIPs.filter((ip) => ip !== ipToRemove));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        ipWhitelistEnabled,
        allowedIPs: ipWhitelistEnabled ? allowedIPs : [],
      },
    );
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddIp();
    }
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">IP Restrictions</h2>
          <p className="text-muted-foreground text-sm">Configure IP address restrictions for {policyLabel} accounts.</p>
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
          <h2 className="text-xl font-semibold">IP Restrictions</h2>
          <p className="text-muted-foreground text-sm">Configure IP address restrictions for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load IP restrictions settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">IP Restrictions</h2>
        <p className="text-muted-foreground text-sm">Configure IP address restrictions for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>IP Allowlist</CardTitle>
            <CardDescription>Manage allowed IP addresses and ranges for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-ip-whitelist" className="text-base font-medium">
                  Enable IP whitelist
                </Label>
                <p className="text-muted-foreground text-sm">
                  Only allow logins from specified IP addresses
                </p>
              </div>
              <Switch
                id="enable-ip-whitelist"
                checked={ipWhitelistEnabled}
                onCheckedChange={setIpWhitelistEnabled}
                disabled={isSubmitting}
              />
            </div>

            {ipWhitelistEnabled && (
              <div className="border-t pt-6 space-y-4">
                <div>
                  <Label htmlFor="new-ip" className="text-sm font-medium">
                    Add IP Address or CIDR Range
                  </Label>
                  <p className="text-muted-foreground text-xs mb-2">
                    Enter IP addresses or CIDR ranges (e.g., 192.168.1.1 or 192.168.1.0/24)
                  </p>
                  <div className="flex gap-2">
                    <Input
                      id="new-ip"
                      type="text"
                      placeholder="192.168.1.1"
                      value={newIp}
                      onChange={(e) => setNewIp(e.target.value)}
                      onKeyPress={handleKeyPress}
                      disabled={isSubmitting}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddIp}
                      disabled={isSubmitting || !newIp.trim()}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>

                {allowedIPs.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Allowed IP Addresses</Label>
                    <div className="flex flex-wrap gap-2">
                      {allowedIPs.map((ip) => (
                        <Badge
                          key={ip}
                          variant="secondary"
                          className="flex items-center gap-1.5 px-3 py-1.5 text-sm"
                        >
                          <span>{ip}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveIp(ip)}
                            disabled={isSubmitting}
                            className="ml-1 rounded-full hover:bg-destructive/20 p-0.5 transition-colors"
                            aria-label={`Remove ${ip}`}
                          >
                            <X className="size-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {allowedIPs.length === 0 && (
                  <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    No IP addresses added. Add IP addresses or CIDR ranges above.
                  </div>
                )}
              </div>
            )}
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

