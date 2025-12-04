import { systemSettingsServerService } from "@/services/settings/system.server";
import { SystemSettingsPageClient } from "./_components/system-settings-page-client";

export default async function SystemSettingsPage() {
  const initialSettings = await systemSettingsServerService.getSettings();

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            System & Maintenance Settings
          </h1>
          <p className="text-muted-foreground">
            Manage audit logging, cleanup jobs, health checks, and system
            maintenance tasks.
          </p>
        </div>
        <SystemSettingsPageClient initialSettings={initialSettings} />
      </div>
    </div>
  );
}

