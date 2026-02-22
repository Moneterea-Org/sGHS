import { BlockchainSettingsPageClient } from "./_components/blockchain-settings-page-client";
import { blockchainSettingsServerService } from "@/services/blockchain-settings.server";

export default async function Page() {
  const initialData = await blockchainSettingsServerService.getSettings();
  return <BlockchainSettingsPageClient initialData={initialData} />;
}