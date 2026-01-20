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

interface SessionManagementProps {
  policyType: SecurityPolicyType;
}

// Convert milliseconds to minutes
const msToMinutes = (ms: number | undefined | null): string => {
  if (!ms) return "0";
  return Math.round(ms / (60 * 1000)).toString();
};

// Convert minutes to milliseconds
const minutesToMs = (minutes: string): number => {
  const num = parseInt(minutes, 10);
  return isNaN(num) ? 0 : num * 60 * 1000;
};

export function SessionManagement({ policyType }: SessionManagementProps) {
  const policyLabel = policyType === "super-admin" ? "Super Admin" : "Normal Staff";
  
  const { data: policy, isLoading, error } = useAuthPolicy(policyType);
  const updatePolicy = useUpdateAuthPolicy(policyType);
  
  const [maxSessionDuration, setMaxSessionDuration] = useState("720");
  const [idleTimeout, setIdleTimeout] = useState("30");
  const [maxConcurrentSessions, setMaxConcurrentSessions] = useState("2");
  const [requireReauthForCritical, setRequireReauthForCritical] = useState(false);
  const [reauthValidityWindow, setReauthValidityWindow] = useState("5");

  // Initialize form state from policy data
  useEffect(() => {
    if (policy) {
      setMaxSessionDuration(msToMinutes(policy.maxSessionDuration));
      setIdleTimeout(msToMinutes(policy.idleTimeout));
      setMaxConcurrentSessions(policy.maxConcurrentSessions?.toString() ?? "2");
      setRequireReauthForCritical(policy.requireReauthForCritical ?? false);
      setReauthValidityWindow(msToMinutes(policy.reauthValidityWindow));
    }
  }, [policy]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updatePolicy.mutate(
      {
        maxSessionDuration: minutesToMs(maxSessionDuration),
        idleTimeout: minutesToMs(idleTimeout),
        maxConcurrentSessions: parseInt(maxConcurrentSessions, 10) || 1,
        requireReauthForCritical,
        reauthValidityWindow: minutesToMs(reauthValidityWindow),
      },
    );
  };

  const isSubmitting = updatePolicy.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Session Management</h2>
          <p className="text-muted-foreground text-sm">Configure session timeout and management settings for {policyLabel} accounts.</p>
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
          <h2 className="text-xl font-semibold">Session Management</h2>
          <p className="text-muted-foreground text-sm">Configure session timeout and management settings for {policyLabel} accounts.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load session management settings. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Session Management</h2>
        <p className="text-muted-foreground text-sm">Configure session timeout and management settings for {policyLabel} accounts.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Session Configuration</CardTitle>
            <CardDescription>Manage session timeout, concurrent sessions, and session security for {policyLabel} users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="space-y-2 flex-1">
                <Label htmlFor="max-session-duration" className="text-sm font-medium">
                  Maximum session duration before forced re-authentication
                </Label>
                <p className="text-muted-foreground text-xs">Time in minutes before users must re-authenticate</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-session-duration"
                    type="number"
                    min="1"
                    value={maxSessionDuration}
                    onChange={(e) => setMaxSessionDuration(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">minutes</span>
                </div>
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="idle-timeout" className="text-sm font-medium">
                  Time of inactivity before session expires
                </Label>
                <p className="text-muted-foreground text-xs">Session will expire after this period of inactivity</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="idle-timeout"
                    type="number"
                    min="1"
                    value={idleTimeout}
                    onChange={(e) => setIdleTimeout(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">minutes</span>
                </div>
              </div>

              <div className="space-y-2 flex-1">
                <Label htmlFor="max-concurrent-sessions" className="text-sm font-medium">
                  Maximum number of simultaneous active sessions
                </Label>
                <p className="text-muted-foreground text-xs">Limit how many concurrent sessions a user can have</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-concurrent-sessions"
                    type="number"
                    min="1"
                    value={maxConcurrentSessions}
                    onChange={(e) => setMaxConcurrentSessions(e.target.value)}
                    disabled={isSubmitting}
                    className="w-24"
                  />
                  <span className="text-muted-foreground text-sm">sessions</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 flex-1">
                  <Label htmlFor="require-reauth" className="text-base font-medium">
                    Force re-authentication before performing sensitive operations
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Require users to re-authenticate before accessing critical functions
                  </p>
                </div>
                <Switch
                  id="require-reauth"
                  checked={requireReauthForCritical}
                  onCheckedChange={setRequireReauthForCritical}
                  disabled={isSubmitting}
                />
              </div>

              {requireReauthForCritical && (
                <div className="space-y-2 pl-6 border-l-2">
                  <Label htmlFor="reauth-validity" className="text-sm font-medium">
                    How long re-authentication remains valid for critical actions
                  </Label>
                  <p className="text-muted-foreground text-xs">Time window in minutes after re-authentication</p>
                  <div className="flex items-center gap-2">
                    <Input
                      id="reauth-validity"
                      type="number"
                      min="1"
                      value={reauthValidityWindow}
                      onChange={(e) => setReauthValidityWindow(e.target.value)}
                      disabled={isSubmitting}
                      className="w-24"
                    />
                    <span className="text-muted-foreground text-sm">minutes</span>
                  </div>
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

