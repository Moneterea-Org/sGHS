import { applicationSettingsServerService } from "@/services/settings/application.server";
import { ApplicationSettingsPageClient } from "./_components/application-settings-page-client";

export default async function ApplicationSettingsPage() {
  // Fetch initial data server-side
  const initialData = await applicationSettingsServerService.getSettings();

  return <ApplicationSettingsPageClient initialData={initialData} />;
}

