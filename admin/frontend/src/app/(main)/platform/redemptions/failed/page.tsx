import { failedRedemptionsServerService } from "@/services/failed-redemptions.server";
import { FailedRedemption } from "@/services/failed-redemptions.service";
import { FailedRedemptionsPageClient } from "./_components/failed-redemptions-page-client";

export default async function FailedRedemptionsPage() {
  // Fetch failed redemptions server-side on page load
  let initialData: FailedRedemption[] = [];

  try {
    initialData = await failedRedemptionsServerService.getAllFailedRedemptions();
  } catch (error) {
    console.error("Failed to fetch failed redemptions server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <FailedRedemptionsPageClient initialData={initialData} />;
}

