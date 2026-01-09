"use client";

import { BlockchainSettings } from "@/types/settings/blockchain";
import { useBlockchainSettings } from "@/hooks/settings/use-blockchain-settings";
import { BlockchainSettingsForm } from "./blockchain-settings-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

interface BlockchainSettingsPageClientProps {
  initialSettings: BlockchainSettings | null;
}

export function BlockchainSettingsPageClient({
  initialSettings,
}: BlockchainSettingsPageClientProps) {
  const {
    data: settings,
    isLoading,
    error,
  } = useBlockchainSettings(initialSettings ?? undefined);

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
          Failed to load blockchain settings: {error.message}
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
          No blockchain settings could be loaded. This might indicate a
          configuration issue.
        </AlertDescription>
      </Alert>
    );
  }

  return <BlockchainSettingsForm settings={settings} />;
}

