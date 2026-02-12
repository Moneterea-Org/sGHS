import { redemptionsServerService } from "@/services/redemptions.server";
import { CompletedRedemptionsPageClient } from "./_components/completed-redemptions-page-client";

export default async function Page() {
  const initialData = await redemptionsServerService.getCompletedRedemptions();
  const initialDataUpdatedAt = Date.now();

  return <CompletedRedemptionsPageClient initialData={initialData} initialDataUpdatedAt={initialDataUpdatedAt} />;
}

