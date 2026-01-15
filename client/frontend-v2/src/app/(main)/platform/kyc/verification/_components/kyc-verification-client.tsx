"use client";

import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useKycDetails } from "@/hooks/use-kyc";

interface KYCVerificationClientProps {
  initialKycDetails: any;
  initialDataUpdatedAt?: number;
  user: any;
}

const STEP_STATUS_CONFIG = {
  PENDING: { label: "Pending", variant: "secondary" as const, icon: Clock, color: "text-muted-foreground" },
  APPROVED: { label: "Approved", variant: "default" as const, icon: CheckCircle2, color: "text-green-600" },
  REJECTED: { label: "Rejected", variant: "destructive" as const, icon: XCircle, color: "text-destructive" },
  VERIFIED: { label: "Verified", variant: "default" as const, icon: CheckCircle2, color: "text-green-600" },
  COMPLETED: { label: "Completed", variant: "default" as const, icon: CheckCircle2, color: "text-green-600" },
};

export function KYCVerificationClient({ initialKycDetails, initialDataUpdatedAt, user }: KYCVerificationClientProps) {
  const { data, isLoading, error } = useKycDetails(initialKycDetails, initialDataUpdatedAt);
  const kycDetails = data ?? initialKycDetails;
  
  // Handle error state (only show if no initial data)
  if (error && !initialKycDetails) {
    return (
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">KYC Verification Status</h1>
          <p className="text-muted-foreground">Track the progress of your Know Your Customer verification</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-4 p-8">
            <p className="text-muted-foreground text-sm">Failed to load KYC details. Please try again.</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!kycDetails) {
    return null;
  }
  
  const steps = kycDetails.verificationStatus?.steps || {};
  const isBusiness = user.type === "BUSINESS" || user.accountType === "BUSINESS";

  const getStepStatus = (stepKey: string) => {
    const step = steps[stepKey];
    if (!step) return STEP_STATUS_CONFIG.PENDING;
    const status = step.status?.toUpperCase() || "PENDING";
    return STEP_STATUS_CONFIG[status as keyof typeof STEP_STATUS_CONFIG] || STEP_STATUS_CONFIG.PENDING;
  };

  const businessSteps = [
    { key: "businessRegistration", title: "Business Registration Verification", description: "Verify business registration with Ghana Registrar General" },
    { key: "companyDocuments", title: "Company Documents Verification", description: "Verify Certificate of Incorporation, Tax Certificate, and other documents" },
    { key: "directorsKyc", title: "Directors KYC", description: "All directors must complete individual KYC" },
    { key: "uboVerification", title: "UBO Verification", description: "All beneficial owners (>25% ownership) must complete KYC" },
    { key: "businessAddress", title: "Business Address Verification", description: "Verify business operating address" },
    { key: "sanctionsScreening", title: "Sanctions & PEP Screening", description: "Screen company, directors, and UBOs against sanctions lists" },
    { key: "businessActivity", title: "Business Activity Verification", description: "Verify business activities and operations" },
    { key: "riskAssessment", title: "Risk Assessment", description: "Assess overall business risk profile" },
  ];

  const individualSteps = [
    { key: "documentValidation", title: "Document Validation", description: "All uploaded IDs and documents must be verified for authenticity" },
    { key: "faceMatch", title: "Face Match Verification", description: "AI-powered face-matching or liveness detection for selfie validation" },
    { key: "sanctionsScreening", title: "Sanctions & PEP Screening", description: "Users screened against global sanctions and politically exposed person lists" },
    { key: "addressValidation", title: "Proof of Address Validation", description: "Automated or manual verification of address documents" },
    { key: "riskScoring", title: "Risk Scoring", description: "Assign low, medium, or high risk score for each user based on KYC data and screening" },
    { key: "approvalAudit", title: "Approval & Audit Trail", description: "Compliance team approves verified accounts and maintains audit logs for regulators" },
  ];

  const verificationSteps = isBusiness ? businessSteps : individualSteps;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">KYC Verification Status</h1>
        <p className="text-muted-foreground">Track the progress of your Know Your Customer verification</p>
      </div>

      {/* Verification Steps */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Verification Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {verificationSteps.map((step, index) => {
              const stepData = steps[step.key];
              const statusConfig = getStepStatus(step.key);
              const StatusIcon = statusConfig.icon;
              const isCompleted = stepData?.status?.toUpperCase() === "APPROVED" || stepData?.status?.toUpperCase() === "VERIFIED" || stepData?.status?.toUpperCase() === "COMPLETED";
              const isRejected = stepData?.status?.toUpperCase() === "REJECTED";

              return (
                <div key={step.key} className="flex items-start gap-4 p-4 border rounded-lg">
                  <div className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2 flex-shrink-0",
                    isCompleted && "border-green-500 bg-green-50 text-green-600",
                    isRejected && "border-destructive bg-destructive/10 text-destructive",
                    !isCompleted && !isRejected && "border-muted bg-muted/50 text-muted-foreground"
                  )}>
                    {isCompleted || isRejected ? (
                      <StatusIcon className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-medium">{index + 1}</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{step.title}</h3>
                      <Badge variant={statusConfig.variant} className="text-xs">
                        {statusConfig.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                    {stepData?.completedAt && (
                      <p className="text-xs text-muted-foreground">
                        Completed: {format(new Date(stepData.completedAt), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                    )}
                    {stepData?.rejectionReason && (
                      <p className="text-xs text-destructive mt-1">Reason: {stepData.rejectionReason}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

