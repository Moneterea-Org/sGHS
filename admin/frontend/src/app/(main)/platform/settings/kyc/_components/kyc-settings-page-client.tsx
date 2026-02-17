"use client";

import dynamic from "next/dynamic";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

import { KycSettings } from "@/types/settings/kyc";
import { useKycSettings } from "@/hooks/settings/use-kyc-settings";

// Dynamically import settings form (heavy with react-hook-form, zod, etc.)
const KycSettingsForm = dynamic(
  () => import("./kyc-settings-form").then((mod) => ({
    default: mod.KycSettingsForm,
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

interface KycSettingsPageClientProps {
  initialSettings: KycSettings;
}

export function KycSettingsPageClient({
  initialSettings,
}: KycSettingsPageClientProps) {
  const {
    data: settings,
    isLoading,
    error,
  } = useKycSettings(initialSettings);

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
          Failed to load KYC/AML settings: {error.message}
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
          No KYC/AML settings could be loaded. This might indicate a
          configuration issue.
        </AlertDescription>
      </Alert>
    );
  }

  return <KycSettingsForm settings={settings} />;
}

