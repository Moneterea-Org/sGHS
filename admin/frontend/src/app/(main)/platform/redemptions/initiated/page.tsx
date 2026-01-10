import { initiatedRedemptionsServerService } from "@/services/initiated-redemptions.server";
import { PendingRedemption } from "@/types/pending-redemptions";
import { InitiatedRedemptionsPageClient } from "./_components/initiated-redemptions-page-client";

export default async function InitiatedRedemptionsPage() {
  // Fetch initiated redemptions server-side on page load
  let initialData: PendingRedemption[] = [];

  try {
    initialData = await initiatedRedemptionsServerService.getAllInitiatedRedemptions();
  } catch (error) {
    console.error("Failed to fetch initiated redemptions server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <InitiatedRedemptionsPageClient initialData={initialData} />;
}

