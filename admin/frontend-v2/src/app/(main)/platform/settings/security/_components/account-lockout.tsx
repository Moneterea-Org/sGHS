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

interface AccountLockoutProps {
  policyType: SecurityPolicyType;
}

export function AccountLockout({ policyType }: AccountLockoutProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [maxFailedLoginAttempts, setMaxFailedLoginAttempts] = useState("3");
  const [accountLockDurationMinutes, setAccountLockDurationMinutes] = useState("30");
  const [autoUnlockAfterLockout, setAutoUnlockAfterLockout] = useState(false);
  const [notifyOnAccountLockout, setNotifyOnAccountLockout] = useState(false);

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setMaxFailedLoginAttempts(policy.maxFailedLoginAttempts?.toString() ?? "3");
      setAccountLockDurationMinutes(policy.accountLockDurationMinutes?.toString() ?? "30");
      setAutoUnlockAfterLockout(policy.autoUnlockAfterLockout ?? false);
      setNotifyOnAccountLockout(policy.notifyOnAccountLockout ?? false);
    }
  }, [policy]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        maxFailedLoginAttempts: parseInt(maxFailedLoginAttempts, 10) || 1,
        accountLockDurationMinutes: parseInt(accountLockDurationMinutes, 10) || 1,
        autoUnlockAfterLockout,
        notifyOnAccountLockout,
      },
    );
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Account Lockout</h2>
          <p className="text-muted-foreground text-sm">Configure account lockout policies for {policyLabel} accounts.</p>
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
          <h2 className="text-xl font-semibold">Account Lockout</h2>
          <p className="text-muted-foreground text-sm">Configure account lockout policies for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load account lockout settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Account Lockout</h2>
        <p className="text-muted-foreground text-sm">Configure account lockout policies for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Lockout Configuration</CardTitle>
            <CardDescription>Manage account lockout thresholds and duration for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="space-y-2 flex-1">
                <Label htmlFor="max-failed-attempts" className="text-sm font-medium">
                  Number of failed login attempts before lockout
                </Label>
                <p className="text-muted-foreground text-xs">Account will be locked after this many failed attempts</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-failed-attempts"
                    type="number"
                    min="1"
                    max="10"
                    value={maxFailedLoginAttempts}
                    onChange={(e) => setMaxFailedLoginAttempts(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">attempts</span>
                </div>
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="lock-duration" className="text-sm font-medium">
                  How long accounts remain locked (max 24 hours)
                </Label>
                <p className="text-muted-foreground text-xs">Duration in minutes before account can be unlocked</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="lock-duration"
                    type="number"
                    min="1"
                    max="1440"
                    value={accountLockDurationMinutes}
                    onChange={(e) => setAccountLockDurationMinutes(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">minutes</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="auto-unlock" className="text-base font-medium">
                    Automatically unlock accounts after lockout duration expires
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Accounts will be automatically unlocked after the lockout duration
                  </p>
                </div>
                <Switch
                  id="auto-unlock"
                  checked={autoUnlockAfterLockout}
                  onCheckedChange={setAutoUnlockAfterLockout}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="notify-lockout" className="text-base font-medium">
                    Send notifications to security team when accounts are locked
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Security team will be notified immediately when an account is locked
                  </p>
                </div>
                <Switch
                  id="notify-lockout"
                  checked={notifyOnAccountLockout}
                  onCheckedChange={setNotifyOnAccountLockout}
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

