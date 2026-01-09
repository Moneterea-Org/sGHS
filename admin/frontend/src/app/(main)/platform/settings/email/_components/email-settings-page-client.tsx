"use client";

import { Loader } from "lucide-react";

import { useEmailSettings } from "@/hooks/settings/use-email-settings";
import { useEmailTemplates } from "@/hooks/use-email-templates";
import { EmailTemplateResponse } from "@/services/mail.service";
import { EmailSettings } from "@/types/settings/email";

import { EmailSettingsForm } from "./email-settings-form";

interface EmailSettingsPageClientProps {
  initialData: EmailSettings;
  initialTemplates: EmailTemplateResponse[];
}

export function EmailSettingsPageClient({
  initialData,
  initialTemplates,
}: EmailSettingsPageClientProps) {
  const { data, isLoading, error } = useEmailSettings(initialData);
  const {
    data: templates,
    isLoading: templatesLoading,
    error: templatesError,
  } = useEmailTemplates(initialTemplates);

  // Use queryData ?? initialData pattern
  const currentData = data ?? initialData;
  const currentTemplates = templates ?? initialTemplates;

  if (
    (isLoading || templatesLoading) &&
    !initialData &&
    initialTemplates.length === 0
  ) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (
    (error || templatesError) &&
    !currentData &&
    currentTemplates.length === 0
  ) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">Failed to load email settings</p>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Email & Communication Settings
          </h1>
          <p className="text-muted-foreground">
            Configure email provider settings, templates, branding, and
            communication preferences.
          </p>
        </div>
        <EmailSettingsForm
          settings={currentData}
          templates={currentTemplates}
        />
      </div>
    </div>
  );
}
