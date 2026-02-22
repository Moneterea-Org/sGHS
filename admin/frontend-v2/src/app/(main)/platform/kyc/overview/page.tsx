import { getKycStatsServer } from "@/lib/api/kyc.server";
import { KycOverviewPageClient } from "./_components/kyc-overview-page-client";

export default async function Page() {
  const initialData = await getKycStatsServer();
  const initialDataUpdatedAt = Date.now();

  return (
    <KycOverviewPageClient
      initialData={initialData}
      initialDataUpdatedAt={initialDataUpdatedAt}
    />
  );
}