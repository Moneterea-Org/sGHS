import { emailSettingsServerService } from "@/services/settings/email.server";
import { EmailSettingsPageClient } from "./_components/email-settings-page-client";

export default async function EmailSettingsPage() {
  // Fetch initial data server-side
  const initialData = await emailSettingsServerService.getSettings();

  return <EmailSettingsPageClient initialData={initialData} />;
}

