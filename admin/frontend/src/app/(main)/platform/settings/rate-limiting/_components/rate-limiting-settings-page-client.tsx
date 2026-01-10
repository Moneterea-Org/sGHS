"use client";

import dynamic from "next/dynamic";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

import { RateLimitingSettings } from "@/types/settings/rate-limiting";
import { useRateLimitingSettings } from "@/hooks/settings/use-rate-limiting-settings";

// Dynamically import settings form (heavy with react-hook-form, zod, etc.)
const RateLimitingSettingsForm = dynamic(
  () => import("./rate-limiting-settings-form").then((mod) => ({
    default: mod.RateLimitingSettingsForm,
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

interface RateLimitingSettingsPageClientProps {
  initialSettings: RateLimitingSettings;
}

export function RateLimitingSettingsPageClient({
  initialSettings,
}: RateLimitingSettingsPageClientProps) {
  const {
    data: settings,
    isLoading,
    error,
  } = useRateLimitingSettings(initialSettings);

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
          Failed to load Rate Limiting & Validation settings: {error.message}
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
          No Rate Limiting & Validation settings could be loaded. This might
          indicate a configuration issue.
        </AlertDescription>
      </Alert>
    );
  }

  return <RateLimitingSettingsForm settings={settings} />;
}

