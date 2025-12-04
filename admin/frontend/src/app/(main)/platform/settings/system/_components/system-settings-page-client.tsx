"use client";

import { SystemSettings } from "@/types/settings/system";
import { useSystemSettings } from "@/hooks/settings/use-system-settings";
import { SystemSettingsForm } from "./system-settings-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

interface SystemSettingsPageClientProps {
  initialSettings: SystemSettings;
}

export function SystemSettingsPageClient({
  initialSettings,
}: SystemSettingsPageClientProps) {
  const {
    data: settings,
    isLoading,
    error,
  } = useSystemSettings(initialSettings);

  if (isLoading && !settings) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error && !settings) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to load System & Maintenance settings: {error.message}
        </AlertDescription>
      </Alert>
    );
  }

  if (!settings) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>No Settings Found</AlertTitle>
        <AlertDescription>
          No System & Maintenance settings could be loaded. This might indicate
          a configuration issue.
        </AlertDescription>
      </Alert>
    );
  }

  return <SystemSettingsForm settings={settings} />;
}

