import { kycServerService } from "@/services/frontend/kyc.server";
import { KycAmlOverview } from "./_components/schema";
import { KYCALMPageClient } from "./_components/kyc-aml-page-client";

export default async function KYCALMPage() {
  // Fetch KYC/AML overview data server-side on page load
  let initialData: KycAmlOverview | undefined = undefined;

  try {
    initialData = await kycServerService.getKycAmlOverview();
  } catch (error) {
    console.error("Failed to fetch KYC/AML overview server-side:", error);
    // If server-side fetch fails, initialData will be undefined
    // Client-side React Query will handle retry
  }

  return <KYCALMPageClient initialData={initialData} />;
}
