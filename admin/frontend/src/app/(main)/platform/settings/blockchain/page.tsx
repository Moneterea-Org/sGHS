import { blockchainSettingsServerService } from "@/services/settings/blockchain.server";
import { BlockchainSettingsPageClient } from "./_components/blockchain-settings-page-client";

export default async function BlockchainSettingsPage() {
  let initialSettings = null;
  try {
    initialSettings = await blockchainSettingsServerService.getSettings();
  } catch (error) {
    // If server-side fetch fails, pass null and let client handle it
    console.error("Failed to fetch blockchain settings:", error);
  }

  return (
    <div className="@container/main flex flex-col gap-6 md:gap-8">
      <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
        <div className="space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Blockchain & Wallet Settings
          </h1>
          <p className="text-muted-foreground">
            Manage smart contract addresses, token configurations, chain settings,
            and wallet integrations.
          </p>
        </div>
        <BlockchainSettingsPageClient initialSettings={initialSettings} />
      </div>
    </div>
  );
}

