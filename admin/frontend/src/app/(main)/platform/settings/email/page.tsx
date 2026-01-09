import { mailServerService } from "@/services/mail.server";
import { emailSettingsServerService } from "@/services/settings/email.server";

import { EmailSettingsPageClient } from "./_components/email-settings-page-client";

export default async function EmailSettingsPage() {
  // Fetch initial data server-side
  const [initialData, initialTemplates] = await Promise.all([
    emailSettingsServerService.getSettings(),
    mailServerService.getAll(),
  ]);

  return (
    <EmailSettingsPageClient
      initialData={initialData}
      initialTemplates={initialTemplates}
    />
  );
}
