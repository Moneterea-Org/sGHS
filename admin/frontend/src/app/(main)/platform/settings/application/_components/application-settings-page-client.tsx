"use client";

import { ApplicationSettings } from "@/types/settings/application";
import { useApplicationSettings } from "@/hooks/settings/use-application-settings";
import { ApplicationSettingsForm } from "./application-settings-form";
import { Loader } from "lucide-react";

interface ApplicationSettingsPageClientProps {
  initialData: ApplicationSettings;
}

export function ApplicationSettingsPageClient({
  initialData,
}: ApplicationSettingsPageClientProps) {
  const { data, isLoading, error } = useApplicationSettings(initialData);

  // Use queryData ?? initialData pattern
  const currentData = data ?? initialData;

  if (isLoading && !initialData) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error && !currentData) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">Failed to load application settings</p>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Application Configuration
          </h1>
          <p className="text-muted-foreground">
            Configure server settings, CORS policies, validation rules, and
            cookie preferences.
          </p>
        </div>
        <ApplicationSettingsForm settings={currentData} />
      </div>
    </div>
  );
}

