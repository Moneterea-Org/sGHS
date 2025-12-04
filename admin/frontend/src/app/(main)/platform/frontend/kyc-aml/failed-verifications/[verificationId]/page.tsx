import { kycServerService } from "@/services/frontend/kyc.server";
import { FailedVerification } from "../_components/schema";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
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
  let initialFailedVerifications: FailedVerification[] = [];
  let initialPendingVerifications: PendingVerification[] = [];
  let initialKycDetails: KycDetails | undefined = undefined;

  try {
    // Fetch all in parallel
    const [failedVerifications, pendingVerifications, kycDetails] =
      await Promise.all([
        kycServerService.getFailedVerifications().catch(() => []),
        kycServerService.getPendingVerifications().catch(() => []),
        kycServerService.getKycDetailsById(verificationId).catch(() => undefined),
      ]);

    initialFailedVerifications = failedVerifications;
    initialPendingVerifications = pendingVerifications;
    initialKycDetails = kycDetails;
  } catch (error) {
    console.error("Failed to fetch verification data server-side:", error);
    // If server-side fetch fails, initialData will be empty/undefined
    // Client-side React Query will handle retry
  }

  // Find the verification in failed or pending list
  const verification =
    initialFailedVerifications.find((v) => v.id === verificationId) ||
    initialPendingVerifications.find((v) => v.id === verificationId);

  return (
    <KYCVerificationDetailsPageClient
      verificationId={verificationId}
      initialVerification={verification}
      initialKycDetails={initialKycDetails}
    />
  );
}

