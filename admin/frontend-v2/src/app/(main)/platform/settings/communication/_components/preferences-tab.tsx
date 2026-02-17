"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { useEmailSettings, useUpdateEmailSettings } from "@/hooks/use-email-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";

export function PreferencesTab() {
  const { data: settings, isLoading, error } = useEmailSettings();
  const updateSettings = useUpdateEmailSettings();

  const [enableNotifications, setEnableNotifications] = useState(false);
  const [enableMarketing, setEnableMarketing] = useState(false);
  const [enableSecurityAlerts, setEnableSecurityAlerts] = useState(false);
  const [enableSystemUpdates, setEnableSystemUpdates] = useState(false);

  useEffect(() => {
    if (settings) {
      setEnableNotifications(settings.preferences.enableNotifications);
      setEnableMarketing(settings.preferences.enableMarketing);
      setEnableSecurityAlerts(settings.preferences.enableSecurityAlerts);
      setEnableSystemUpdates(settings.preferences.enableSystemUpdates);
    }
  }, [settings]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updateSettings.mutate(
      {
        preferences: {
          enableNotifications,
          enableMarketing,
          enableSecurityAlerts,
          enableSystemUpdates,
        },
      },
      {
        onSuccess: () => {
          toast.success("Communication preferences updated successfully");
        },
        onError: (error) => {
          const apiError = ErrorHandler.parseApiError(error);
          toast.error("Failed to update communication preferences", {
            description: ErrorHandler.getUserMessage(apiError),
          });
        },
      },
    );
  };

  const isSubmitting = updateSettings.isPending;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Preferences</h2>
          <p className="text-muted-foreground text-sm">Configure communication preferences and default settings.</p>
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
          <h2 className="text-xl font-semibold">Preferences</h2>
          <p className="text-muted-foreground text-sm">Configure communication preferences and default settings.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load communication preferences. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Preferences</h2>
        <p className="text-muted-foreground text-sm">Configure communication preferences and default settings.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Communication Preferences</CardTitle>
            <CardDescription>Manage default communication settings and preferences.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-notifications" className="text-base">
                  Send general notification emails to users
                </Label>
                <p className="text-sm text-muted-foreground">
                  Enable sending general notification emails to users for account updates and important information.
                </p>
              </div>
              <Switch
                id="enable-notifications"
                checked={enableNotifications}
                onCheckedChange={setEnableNotifications}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-marketing" className="text-base">
                  Send marketing and promotional emails to users
                </Label>
                <p className="text-sm text-muted-foreground">
                  Enable sending marketing and promotional emails to users about new features and offers.
                </p>
              </div>
              <Switch
                id="enable-marketing"
                checked={enableMarketing}
                onCheckedChange={setEnableMarketing}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-security-alerts" className="text-base">
                  Send security-related alerts and warnings
                </Label>
                <p className="text-sm text-muted-foreground">
                  Enable sending security-related alerts and warnings to users for suspicious activities and account security.
                </p>
              </div>
              <Switch
                id="enable-security-alerts"
                checked={enableSecurityAlerts}
                onCheckedChange={setEnableSecurityAlerts}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5 flex-1">
                <Label htmlFor="enable-system-updates" className="text-base">
                  Send system update and maintenance notifications
                </Label>
                <p className="text-sm text-muted-foreground">
                  Enable sending system update and maintenance notifications to users about platform changes and scheduled maintenance.
                </p>
              </div>
              <Switch
                id="enable-system-updates"
                checked={enableSystemUpdates}
                onCheckedChange={setEnableSystemUpdates}
                disabled={isSubmitting}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Preferences"
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
