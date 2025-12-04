import { securitySettingsServerService } from "@/services/settings/security.server";
import { SecuritySettingsPageClient } from "./_components/security-settings-page-client";

export default async function SecuritySettingsPage() {
  // Fetch initial data server-side
  const initialData = await securitySettingsServerService.getSettings();

  return <SecuritySettingsPageClient initialData={initialData} />;
}

