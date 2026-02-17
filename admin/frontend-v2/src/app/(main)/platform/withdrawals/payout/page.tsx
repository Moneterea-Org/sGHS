import { redemptionsServerService } from "@/services/redemptions.server";
import { BurnedRedemptionsPageClient } from "./_components/burned-redemptions-page-client";

export default async function Page() {
  const initialData = await redemptionsServerService.getBurnedRedemptions();
  const initialDataUpdatedAt = Date.now();

  return <BurnedRedemptionsPageClient initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />;
}