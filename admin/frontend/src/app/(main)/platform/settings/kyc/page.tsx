import { kycSettingsServerService } from "@/services/settings/kyc.server";
import { KycSettingsPageClient } from "./_components/kyc-settings-page-client";

export default async function KycSettingsPage() {
  const initialSettings = await kycSettingsServerService.getSettings();

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            KYC/AML Integration Settings
          </h1>
          <p className="text-muted-foreground">
            Configure KYC provider settings, verification thresholds, document
            checks, and AML screening.
          </p>
        </div>
        <KycSettingsPageClient initialSettings={initialSettings} />
      </div>
    </div>
  );
}

