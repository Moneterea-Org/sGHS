"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { useAuthPolicy } from "@/hooks/use-auth-policy";
import { useUpdateAuthPolicy } from "@/hooks/use-auth-policy-actions";
import type { SecurityPolicyType } from "@/lib/api/auth-policy";

interface PasswordPoliciesProps {
  policyType: SecurityPolicyType;
}

export function PasswordPolicies({ policyType }: PasswordPoliciesProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [minPasswordLength, setMinPasswordLength] = useState("8");
  const [passwordExpiryDays, setPasswordExpiryDays] = useState("90");
  const [requireUppercase, setRequireUppercase] = useState(false);
  const [requireLowercase, setRequireLowercase] = useState(false);
  const [requireNumber, setRequireNumber] = useState(false);
  const [requireSpecialChar, setRequireSpecialChar] = useState(false);

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setMinPasswordLength(policy.minPasswordLength?.toString() ?? "8");
      setPasswordExpiryDays(policy.passwordExpiryDays?.toString() ?? "90");
      setRequireUppercase(policy.requireUppercase ?? false);
      setRequireLowercase(policy.requireLowercase ?? false);
      setRequireNumber(policy.requireNumber ?? false);
      setRequireSpecialChar(policy.requireSpecialChar ?? false);
    }
  }, [policy]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        minPasswordLength: parseInt(minPasswordLength, 10) || 8,
        passwordExpiryDays: parseInt(passwordExpiryDays, 10) || 0,
        requireUppercase,
        requireLowercase,
        requireNumber,
        requireSpecialChar,
      },
    );
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Password Policies</h2>
          <p className="text-muted-foreground text-sm">Configure password requirements and policies for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-20 w-full" />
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
          <h2 className="text-xl font-semibold">Password Policies</h2>
          <p className="text-muted-foreground text-sm">Configure password requirements and policies for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load password policy settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Password Policies</h2>
        <p className="text-muted-foreground text-sm">Configure password requirements and policies for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Password Requirements</CardTitle>
            <CardDescription>Manage password complexity, expiration, and history settings for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="space-y-2 flex-1">
                <Label htmlFor="min-password-length" className="text-sm font-medium">
                  Minimum password length (6-32 characters)
                </Label>
                <p className="text-muted-foreground text-xs">Minimum number of characters required in passwords</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="min-password-length"
                    type="number"
                    min="6"
                    max="32"
                    value={minPasswordLength}
                    onChange={(e) => setMinPasswordLength(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">characters</span>
                </div>
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="password-expiry" className="text-sm font-medium">
                  Days until password expires (0 = no expiry)
                </Label>
                <p className="text-muted-foreground text-xs">Number of days before password must be changed</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="password-expiry"
                    type="number"
                    min="0"
                    value={passwordExpiryDays}
                    onChange={(e) => setPasswordExpiryDays(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">days</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-uppercase" className="text-base font-medium">
                    Passwords must contain at least one uppercase letter
                  </Label>
                </div>
                <Switch
                  id="require-uppercase"
                  checked={requireUppercase}
                  onCheckedChange={setRequireUppercase}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-lowercase" className="text-base font-medium">
                    Passwords must contain at least one lowercase letter
                  </Label>
                </div>
                <Switch
                  id="require-lowercase"
                  checked={requireLowercase}
                  onCheckedChange={setRequireLowercase}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-number" className="text-base font-medium">
                    Passwords must contain at least one number
                  </Label>
                </div>
                <Switch
                  id="require-number"
                  checked={requireNumber}
                  onCheckedChange={setRequireNumber}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-special" className="text-base font-medium">
                    Passwords must contain at least one special character (!@#$%^&*)
                  </Label>
                </div>
                <Switch
                  id="require-special"
                  checked={requireSpecialChar}
                  onCheckedChange={setRequireSpecialChar}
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

