import { pendingRedemptionsServerService } from "@/services/pending-redemptions.server";
import { PendingRedemption } from "@/types/pending-redemptions";
import { PendingRedemptionsPageClient } from "./_components/pending-redemptions-page-client";

export default async function PendingRedemptionsPage() {
  // Fetch pending redemptions server-side on page load
  let initialData: PendingRedemption[] = [];

  try {
    initialData = await pendingRedemptionsServerService.getAllPendingRedemptions();
  } catch (error) {
    console.error("Failed to fetch pending redemptions server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <PendingRedemptionsPageClient initialData={initialData} />;
}