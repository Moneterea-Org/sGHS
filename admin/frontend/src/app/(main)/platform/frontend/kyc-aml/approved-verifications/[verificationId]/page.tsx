import { kycServerService } from "@/services/frontend/kyc.server";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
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
  let initialApprovedVerifications: ApprovedVerification[] = [];
  let initialKycDetails: KycDetails | undefined = undefined;

  try {
    // Fetch verifications first to get the type
    const [pendingVerifications, approvedVerifications] = await Promise.all([
      kycServerService.getPendingVerifications().catch(() => []),
      kycServerService.getApprovedVerifications().catch(() => []),
    ]);

    initialPendingVerifications = pendingVerifications;
    initialApprovedVerifications = approvedVerifications;

    // Find the verification to get its type
    const verification =
      pendingVerifications.find((v) => v.id === verificationId) ||
      approvedVerifications.find((v) => v.id === verificationId);

    // Fetch KYC details with the type
    if (verification) {
      const kycDetails = await kycServerService
        .getKycDetailsById(verificationId, verification.type)
        .catch(() => undefined);
      initialKycDetails = kycDetails;
    }
  } catch (error) {
    console.error("Failed to fetch verification data server-side:", error);
    // If server-side fetch fails, initialData will be empty/undefined
    // Client-side React Query will handle retry
  }

  // Find the verification in pending or approved list
  const verification =
    initialPendingVerifications.find((v) => v.id === verificationId) ||
    initialApprovedVerifications.find((v) => v.id === verificationId);

  return (
    <KYCVerificationDetailsPageClient
      verificationId={verificationId}
      initialVerification={verification}
      initialKycDetails={initialKycDetails}
    />
  );
}

