"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { useAuthPolicy } from "@/hooks/use-auth-policy";
import { useUpdateAuthPolicy } from "@/hooks/use-auth-policy-actions";
import type { SecurityPolicyType } from "@/lib/api/auth-policy";

interface MfaSettingsProps {
  policyType: SecurityPolicyType;
}

export function MfaSettings({ policyType }: MfaSettingsProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [requireMfa, setRequireMfa] = useState(false);
  const [requireWebAuthn, setRequireWebAuthn] = useState(false);

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setRequireMfa(policy.mfaRequired ?? false);
      setRequireWebAuthn(policy.requireHardwareKey ?? false);
    }
  }, [policy]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        mfaRequired: requireMfa,
        requireHardwareKey: requireWebAuthn,
      },
    );
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Multi-Factor Authentication (MFA)</h2>
          <p className="text-muted-foreground text-sm">Configure MFA requirements for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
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
          <h2 className="text-xl font-semibold">Multi-Factor Authentication (MFA)</h2>
          <p className="text-muted-foreground text-sm">Configure MFA requirements for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load MFA settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Multi-Factor Authentication (MFA)</h2>
        <p className="text-muted-foreground text-sm">Configure MFA requirements for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>MFA Configuration</CardTitle>
            <CardDescription>Manage multi-factor authentication settings for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="require-mfa" className="text-base font-medium">
                  Require multi-factor authentication for all logins
                </Label>
                <p className="text-muted-foreground text-sm">
                  All {policyLabel.toLowerCase()} users will be required to enable and use MFA for authentication.
                </p>
              </div>
              <Switch
                id="require-mfa"
                checked={requireMfa}
                onCheckedChange={setRequireMfa}
                disabled={isSubmitting}
              />
            </div>

            <div className="border-t pt-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-webauthn" className="text-base font-medium">
                    Require hardware security keys (WebAuthn) for authentication
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    {policyLabel} users must use hardware security keys (FIDO2/WebAuthn) for authentication. This provides the highest level of security.
                  </p>
                </div>
                <Switch
                  id="require-webauthn"
                  checked={requireWebAuthn}
                  onCheckedChange={setRequireWebAuthn}
                  disabled={isSubmitting || !requireMfa}
                />
              </div>
              {!requireMfa && (
                <p className="text-muted-foreground text-xs mt-2">
                  Enable MFA requirement above to configure WebAuthn settings.
                </p>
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

