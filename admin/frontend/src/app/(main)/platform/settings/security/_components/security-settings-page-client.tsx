"use client";

import dynamic from "next/dynamic";
import { Loader } from "lucide-react";

import { SecuritySettings } from "@/types/settings/security";
import { useSecuritySettings } from "@/hooks/settings/use-security-settings";

// Dynamically import settings form (heavy with react-hook-form, zod, etc.)
const SecuritySettingsForm = dynamic(
  () => import("./security-settings-form").then((mod) => ({
    default: mod.SecuritySettingsForm,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center p-8">
        <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
    ssr: false,
  }
);

interface SecuritySettingsPageClientProps {
  initialData: SecuritySettings;
}

export function SecuritySettingsPageClient({
  initialData,
}: SecuritySettingsPageClientProps) {
  const { data, isLoading, error } = useSecuritySettings(initialData);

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
        <p className="text-destructive">Failed to load security settings</p>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Security & Authentication Settings
          </h1>
          <p className="text-muted-foreground">
            Configure security policies for Super Admin and Normal Staff, including MFA, IP restrictions, session management, password policies, and account lockout settings.
          </p>
        </div>
        <SecuritySettingsForm settings={currentData} />
      </div>
    </div>
  );
}

