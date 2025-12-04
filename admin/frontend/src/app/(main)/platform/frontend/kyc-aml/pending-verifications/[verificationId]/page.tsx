import { kycServerService } from "@/services/frontend/kyc.server";
import { PendingVerification } from "../../_components/schema";
import { KycDetails } from "@/services/frontend/kyc.service";
import { KYCVerificationDetailsPageClient } from "./_components/kyc-verification-details-page-client";

interface PageProps {
  params: Promise<{ verificationId: string }>;
}

export default async function KYCVerificationDetailsPage({
  params,
}: PageProps) {
  const { verificationId } = await params;

  // Fetch data server-side on page load
  let initialPendingVerifications: PendingVerification[] = [];
  let initialKycDetails: KycDetails | undefined = undefined;

  try {
    // Fetch both in parallel
    const [pendingVerifications, kycDetails] = await Promise.all([
      kycServerService.getPendingVerifications().catch(() => []),
      kycServerService.getKycDetailsById(verificationId).catch(() => undefined),
    ]);

    initialPendingVerifications = pendingVerifications;
    initialKycDetails = kycDetails;
  } catch (error) {
    console.error("Failed to fetch verification data server-side:", error);
    // If server-side fetch fails, initialData will be empty/undefined
    // Client-side React Query will handle retry
  }

  // Find the verification in the pending list
  const verification = initialPendingVerifications.find(
    (v) => v.id === verificationId
  );

  return (
    <KYCVerificationDetailsPageClient
      verificationId={verificationId}
      initialVerification={verification}
      initialKycDetails={initialKycDetails}
    />
  );
}

