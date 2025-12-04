import { pendingDepositsServerService } from "@/services/pending-deposits.server";
import { PendingDeposit } from "@/types/pending-deposits";
import { PendingDepositsPageClient } from "./_components/pending-deposits-page-client";

export default async function PendingDepositsPage() {
  // Fetch pending deposits server-side on page load
  let initialData: PendingDeposit[] = [];

  try {
    initialData = await pendingDepositsServerService.getAllPendingDeposits();
  } catch (error) {
    console.error("Failed to fetch pending deposits server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <PendingDepositsPageClient initialData={initialData} />;
}