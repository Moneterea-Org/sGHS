import { kycServerService } from "@/services/frontend/kyc.server";
import { KycAmlOverview } from "./_components/schema";
import { KYCALMPageClient } from "./_components/kyc-aml-page-client";

export default async function KYCALMPage() {
  // Fetch KYC/AML overview data server-side on page load
  // Server service returns null for 401/500 errors, throws for other client errors
  const initialData = await kycServerService.getKycAmlOverview();
  const initialDataUpdatedAt = initialData ? Date.now() : undefined;

  return (
    <KYCALMPageClient
      initialData={initialData ?? undefined}
      initialDataUpdatedAt={initialDataUpdatedAt}
    />
  );
}
