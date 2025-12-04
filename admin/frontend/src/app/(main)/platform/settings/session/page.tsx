import { sessionSettingsServerService } from "@/services/settings/session.server";
import { SessionSettingsPageClient } from "./_components/session-settings-page-client";

export default async function SessionSettingsPage() {
  const initialSettings = await sessionSettingsServerService.getSettings();

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Session & Access Control Settings
          </h1>
          <p className="text-muted-foreground">
            Manage session timeouts, access policies, IP restrictions,
            geographic controls, and concurrent session limits.
          </p>
        </div>
        <SessionSettingsPageClient initialSettings={initialSettings} />
      </div>
    </div>
  );
}

