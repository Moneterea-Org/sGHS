import { kycServerService } from "@/services/frontend/kyc.server";
import { PendingVerification } from "./_components/schema";
import { PendingVerificationsPageClient } from "./_components/pending-verifications-page-client";

export default async function PendingVerificationsPage() {
  // Fetch pending verifications server-side on page load
  let initialData: PendingVerification[] = [];

  try {
    initialData = await kycServerService.getPendingVerifications();
  } catch (error) {
    console.error("Failed to fetch pending verifications server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <PendingVerificationsPageClient initialData={initialData} />;
}

