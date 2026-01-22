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

interface GeographicRestrictionsProps {
  policyType: SecurityPolicyType;
}

export function GeographicRestrictions({ policyType }: GeographicRestrictionsProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [geoRestrictionEnabled, setGeoRestrictionEnabled] = useState(false);
  const [allowedCountries, setAllowedCountries] = useState<string[]>([]);
  const [blockVPNs, setBlockVPNs] = useState(false);
  const [newCountryCode, setNewCountryCode] = useState("");

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setGeoRestrictionEnabled(policy.geoRestrictionEnabled ?? false);
      setAllowedCountries(policy.allowedCountries ?? []);
      setBlockVPNs(policy.blockVPNs ?? false);
    }
  }, [policy]);

  const handleAddCountry = () => {
    const trimmedCode = newCountryCode.trim().toUpperCase();
    if (trimmedCode && trimmedCode.length === 2 && !allowedCountries.includes(trimmedCode)) {
      setAllowedCountries([...allowedCountries, trimmedCode]);
      setNewCountryCode("");
    }
  };

  const handleRemoveCountry = (countryToRemove: string) => {
    setAllowedCountries(allowedCountries.filter((country) => country !== countryToRemove));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        geoRestrictionEnabled,
        allowedCountries: geoRestrictionEnabled ? allowedCountries : [],
        blockVPNs,
      },
    );
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddCountry();
    }
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Geographic Restrictions</h2>
          <p className="text-muted-foreground text-sm">Configure geographic access restrictions for {policyLabel} accounts.</p>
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
          <h2 className="text-xl font-semibold">Geographic Restrictions</h2>
          <p className="text-muted-foreground text-sm">Configure geographic access restrictions for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load geographic restrictions settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Geographic Restrictions</h2>
        <p className="text-muted-foreground text-sm">Configure geographic access restrictions for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Country Allowlist</CardTitle>
            <CardDescription>Manage allowed countries and regions for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-geo-restriction" className="text-base font-medium">
                  Restrict logins to specific countries
                </Label>
                <p className="text-muted-foreground text-sm">
                  Only allow logins from specified countries
                </p>
              </div>
              <Switch
                id="enable-geo-restriction"
                checked={geoRestrictionEnabled}
                onCheckedChange={setGeoRestrictionEnabled}
                disabled={isSubmitting}
              />
            </div>

            {geoRestrictionEnabled && (
              <div className="border-t pt-6 space-y-6">
                <div>
                  <Label htmlFor="new-country" className="text-sm font-medium">
                    Add Country Code
                  </Label>
                  <p className="text-muted-foreground text-xs mb-2">
                    Enter ISO country codes (e.g., GH, US, GB)
                  </p>
                  <div className="flex gap-2">
                    <Input
                      id="new-country"
                      type="text"
                      placeholder="GH"
                      value={newCountryCode}
                      onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
                      onKeyPress={handleKeyPress}
                      disabled={isSubmitting}
                      className="flex-1 max-w-xs"
                      maxLength={2}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddCountry}
                      disabled={isSubmitting || !newCountryCode.trim() || newCountryCode.trim().length !== 2}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>

                {allowedCountries.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Allowed Countries</Label>
                    <div className="flex flex-wrap gap-2">
                      {allowedCountries.map((country) => (
                        <Badge
                          key={country}
                          variant="secondary"
                          className="flex items-center gap-1.5 px-3 py-1.5 text-sm"
                        >
                          <span>{country}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCountry(country)}
                            disabled={isSubmitting}
                            className="ml-1 rounded-full hover:bg-destructive/20 p-0.5 transition-colors"
                            aria-label={`Remove ${country}`}
                          >
                            <X className="size-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {allowedCountries.length === 0 && (
                  <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    No countries added. Add country codes above.
                  </div>
                )}
              </div>
            )}

            <div className="border-t pt-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="block-vpns" className="text-base font-medium">
                    Block logins from known VPN and proxy services
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Automatically block access attempts from known VPN and proxy IP addresses
                  </p>
                </div>
                <Switch
                  id="block-vpns"
                  checked={blockVPNs}
                  onCheckedChange={setBlockVPNs}
                  disabled={isSubmitting}
                />
              </div>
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

