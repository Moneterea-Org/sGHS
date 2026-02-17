import { redeemFeesServerService } from "@/services/redeem-fees.server";
import { RedeemFeesPageClient } from "./_components/redeem-fees-page-client";

export default async function RedeemFeesPage() {
  // Fetch redeem fees data server-side on page load
  let initialFees: any[] = [];

  try {
    initialFees = await redeemFeesServerService.getFees();
  } catch (error) {
    console.error("Failed to fetch redeem fees server-side:", error);
    // If server-side fetch fails, initialFees will be empty array
    // Client-side React Query will handle retry
  }

  return <RedeemFeesPageClient initialFees={initialFees} />;
}