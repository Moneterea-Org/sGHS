import { kycServerService } from "@/services/frontend/kyc.server";
import { ApprovedVerification } from "./_components/schema";
import { ApprovedVerificationsPageClient } from "./_components/approved-verifications-page-client";

export default async function ApprovedVerificationsPage() {
  // Fetch approved verifications server-side on page load
  let initialData: ApprovedVerification[] = [];

  try {
    initialData = await kycServerService.getApprovedVerifications();
  } catch (error) {
    console.error("Failed to fetch approved verifications server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return <ApprovedVerificationsPageClient initialData={initialData} />;
}

