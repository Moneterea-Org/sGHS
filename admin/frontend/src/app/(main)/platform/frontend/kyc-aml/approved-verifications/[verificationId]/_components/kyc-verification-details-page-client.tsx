"use client";

import { useRouter } from "next/navigation";
import {
  usePendingVerifications,
  useApprovedVerifications,
  useKycDetails,
} from "@/hooks/frontend/use-kyc";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { KycDetails } from "@/services/frontend/kyc.service";
import { KYCVerificationDetailsClient } from "./kyc-verification-details-client";

interface KYCVerificationDetailsPageClientProps {
  verificationId: string;
  initialVerification?: PendingVerification | ApprovedVerification;
  initialKycDetails?: KycDetails;
}

export function KYCVerificationDetailsPageClient({
  verificationId,
  initialVerification,
  initialKycDetails,
}: KYCVerificationDetailsPageClientProps) {
  const router = useRouter();

  // Get pending and approved verifications to find the verification details
  const { data: pendingVerifications, isLoading: isLoadingPending } =
    usePendingVerifications();
  const { data: approvedVerifications, isLoading: isLoadingApproved } =
    useApprovedVerifications();

  // Get KYC details by KYC record ID (verificationId is the KYC record ID)
  const {
    data: kycDetails,
    isLoading: isLoadingDetails,
    isError,
    error,
  } = useKycDetails(verificationId, initialKycDetails);

  // Use data from query or fallback to initialData - ensures data is always available
  const currentPendingVerifications = pendingVerifications ?? [];
  const currentApprovedVerifications = approvedVerifications ?? [];
  const currentKycDetails = kycDetails ?? initialKycDetails;

  // Find the verification in pending or approved list
  const verification =
    currentPendingVerifications.find((v) => v.id === verificationId) ??
    currentApprovedVerifications.find((v) => v.id === verificationId) ??
    initialVerification;

  // Show loading state only if we don't have initialData
  if (
    (isLoadingPending ||
      isLoadingApproved ||
      isLoadingDetails) &&
    !initialVerification &&
    !initialKycDetails
  ) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              KYC Verification Details
            </h1>
            <p className="text-muted-foreground">
              Review KYC verification details and make approval decisions.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Loading verification details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if ((isError && !currentKycDetails) || !verification || !currentKycDetails) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              KYC Verification Details
            </h1>
            <p className="text-muted-foreground">
              Review KYC verification details and make approval decisions.
            </p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error?.message ||
              "Failed to load verification details. Please try again."}
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          onClick={() =>
            router.push("/platform/frontend/kyc-aml/pending-verifications")
          }
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Pending Verifications
        </Button>
      </div>
    );
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push("/platform/frontend/kyc-aml/pending-verifications")
            }
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Pending Verifications
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            KYC Verification Details
          </h1>
          <p className="text-muted-foreground">
            Review KYC verification details and make approval decisions.
          </p>
        </div>
      </div>
      <KYCVerificationDetailsClient
        verification={verification}
        kycDetails={currentKycDetails}
      />
    </div>
  );
}

