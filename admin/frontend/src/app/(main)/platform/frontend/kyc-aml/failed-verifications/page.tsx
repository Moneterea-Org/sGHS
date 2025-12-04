import { kycServerService } from "@/services/frontend/kyc.server";
import { FailedVerification } from "./_components/schema";
import { FailedVerificationsPageClient } from "./_components/failed-verifications-page-client";

export default async function FailedVerificationsPage() {
  // Fetch failed verifications server-side on page load
  let initialData: FailedVerification[] = [];

  try {
    initialData = await kycServerService.getFailedVerifications();
  } catch (error) {
    console.error("Failed to fetch failed verifications server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <FailedVerificationsPageClient initialData={initialData} />;
}

