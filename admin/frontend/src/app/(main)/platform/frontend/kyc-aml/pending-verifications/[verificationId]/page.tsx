"use client";

import { useParams, useRouter } from "next/navigation";
import { usePendingVerifications, useKycDetails } from "@/hooks/frontend/use-kyc";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { KYCVerificationDetailsClient } from "./_components/kyc-verification-details-client";

export default function KYCVerificationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const verificationId = params.verificationId as string;

  // Get pending verifications to find the verification details
  const { data: pendingVerifications, isLoading: isLoadingPending } = usePendingVerifications();
  
  // Find the verification in the pending list
  const verification = pendingVerifications?.find((v) => v.id === verificationId);
  
  // Get KYC details by KYC record ID (verificationId is the KYC record ID)
  const {
    data: kycDetails,
    isLoading: isLoadingDetails,
    isError,
    error,
  } = useKycDetails(verificationId);

  if (isLoadingPending || isLoadingDetails) {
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

  if (isError || !verification || !kycDetails) {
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
            {error?.message || "Failed to load verification details. Please try again."}
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          onClick={() => router.push("/platform/frontend/kyc-aml/pending-verifications")}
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
            onClick={() => router.push("/platform/frontend/kyc-aml/pending-verifications")}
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
        kycDetails={kycDetails}
      />
    </div>
  );
}

