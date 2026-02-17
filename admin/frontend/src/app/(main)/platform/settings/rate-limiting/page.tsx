import { rateLimitingSettingsServerService } from "@/services/settings/rate-limiting.server";
import { RateLimitingSettingsPageClient } from "./_components/rate-limiting-settings-page-client";

export default async function RateLimitingSettingsPage() {
  const initialSettings = await rateLimitingSettingsServerService.getSettings();

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Rate Limiting & Validation Settings
          </h1>
          <p className="text-muted-foreground">
            Configure API rate limits, request throttling, file upload limits,
            and global validation rules.
          </p>
        </div>
        <RateLimitingSettingsPageClient initialSettings={initialSettings} />
      </div>
    </div>
  );
}

