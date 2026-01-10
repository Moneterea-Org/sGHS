"use client";

import dynamic from "next/dynamic";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

import { SessionSettings } from "@/types/settings/session";
import { useSessionSettings } from "@/hooks/settings/use-session-settings";

// Dynamically import settings form (heavy with react-hook-form, zod, etc.)
const SessionSettingsForm = dynamic(
  () => import("./session-settings-form").then((mod) => ({
    default: mod.SessionSettingsForm,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    ),
    ssr: false,
  }
);

interface SessionSettingsPageClientProps {
  initialSettings: SessionSettings;
}

export function SessionSettingsPageClient({
  initialSettings,
}: SessionSettingsPageClientProps) {
  const {
    data: settings,
    isLoading,
    error,
  } = useSessionSettings(initialSettings);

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
          Failed to load Session & Access Control settings: {error.message}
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
          No Session & Access Control settings could be loaded. This might
          indicate a configuration issue.
        </AlertDescription>
      </Alert>
    );
  }

  return <SessionSettingsForm settings={settings} />;
}

