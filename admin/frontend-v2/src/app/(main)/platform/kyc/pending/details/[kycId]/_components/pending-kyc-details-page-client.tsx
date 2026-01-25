"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileText,
  ShieldCheck,
  User,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

import { useApproveKyc, useKycDetails, useRejectKyc, useReviewKycStep } from "@/hooks/use-kyc";
import type { BusinessKycDetails, KycDetails, KycStatus, KycVerificationStep, StandardKycDetails } from "@/lib/api/kyc";

interface PendingKycDetailsPageClientProps {
  kycId: string;
  type?: string;
}

type ComplianceStep = {
  key: string;
  title: string;
  status?: string | null;
  completedAt?: string | null;
  riskScore?: number | null;
};

const standardStepLabels: Record<string, string> = {
  documentValidation: "Document validation",
  faceMatch: "Face match",
  sanctionsScreening: "Sanctions screening",
  addressValidation: "Address validation",
  riskScoring: "Risk assessment",
  approvalAudit: "Approval audit",
};

const businessStepLabels: Record<string, string> = {
  businessRegistration: "Business registration",
  companyDocuments: "Company documents",
  directorsKyc: "Directors KYC",
  uboVerification: "UBO verification",
  businessAddress: "Business address",
  sanctionsScreening: "Sanctions screening",
  businessActivity: "Business activity",
  riskAssessment: "Risk assessment",
};

const statusStyles: Record<string, string> = {
  pending: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  in_progress: "border-sky-500/40 text-sky-600 bg-sky-500/10",
  completed: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  failed: "border-rose-500/40 text-rose-600 bg-rose-500/10",
  verified: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  rejected: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const kycTierOptions = [
  "TIER_1",
  "TIER_2",
  "TIER_3",
  "TIER_4",
  "TIER_5",
  "TIER_6",
  "TIER_7",
  "TIER_8",
  "TIER_9",
  "TIER_10",
];

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${formatDate(value)} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

const getStatusKey = (status?: KycStatus | string | null) => {
  if (!status) return "pending";
  return status.toString().toLowerCase();
};

const getStatusLabel = (status?: KycStatus | string | null) => {
  return getStatusKey(status).replace(/_/g, " ");
};

const getProgressPercent = (details: KycDetails) => {
  // If overallProgress is already a percentage (0-100), use it
  if (details.overallProgress !== undefined && details.overallProgress !== null) {
    // If it's > 100, it's already a percentage, otherwise treat as step count
    const maxSteps = details.type === "BUSINESS" ? 8 : 6;
    return details.overallProgress > maxSteps 
      ? details.overallProgress 
      : Math.round((details.overallProgress / maxSteps) * 100);
  }

  // Calculate from verification steps if overallProgress is missing
  const expectedSteps = details.type === "BUSINESS" 
    ? ["businessRegistration", "companyDocuments", "directorsKyc", "uboVerification", "businessAddress", "sanctionsScreening", "businessActivity", "riskAssessment"]
    : ["documentValidation", "faceMatch", "sanctionsScreening", "addressValidation", "riskScoring", "approvalAudit"];
  
  const maxSteps = expectedSteps.length;
  const steps = details.verificationSteps ?? {};
  
  const completedSteps = expectedSteps.filter((stepKey) => {
    const step = steps[stepKey];
    const status = step?.status?.toLowerCase();
    return status === "completed" || status === "verified";
  }).length;
  
  return Math.round((completedSteps / maxSteps) * 100);
};

const mapStepStatus = (status?: string | null) => {
  const normalized = status?.toLowerCase() ?? "pending";
  if (normalized === "completed" || normalized === "verified") return "completed";
  if (normalized === "failed" || normalized === "rejected") return "failed";
  if (normalized === "in_progress" || normalized === "inprogress") return "in_progress";
  return "pending";
};

const buildComplianceSteps = (details: KycDetails): ComplianceStep[] => {
  const steps: Record<string, KycVerificationStep | undefined> = details.verificationSteps ?? {};
  const labels = details.type === "BUSINESS" ? businessStepLabels : standardStepLabels;
  return Object.keys(labels).map((key) => ({
    key,
    title: labels[key],
    status: steps[key]?.status ?? null,
    completedAt: steps[key]?.completedAt ?? null,
    riskScore: steps[key]?.riskScore ?? null,
  })).filter((step) => step.status !== null || steps[step.key] !== undefined);
};

const documentLabelMap: Record<string, string> = {
  certificateOfIncorporationUrl: "Certificate of incorporation",
  taxCertificateUrl: "Tax certificate",
  articlesOfAssociationUrl: "Articles of association",
  tradingLicenseUrl: "Trading license",
  sectorLicenseUrl: "Sector license",
  proofOfBusinessAddressUrl: "Proof of business address",
  utilityBillUrl: "Utility bill",
  bankStatementUrl: "Bank statement",
  boardResolutionUrl: "Board resolution",
  representativeIdFrontUrl: "Representative ID (front)",
  representativeIdBackUrl: "Representative ID (back)",
  representativeProofOfAuthorityUrl: "Proof of authority",
};

const buildDocuments = (details: KycDetails) => {
  const docs: Array<{ label: string; url?: string | null }> = [];

  if (details.documents) {
    for (const [key, url] of Object.entries(details.documents)) {
      docs.push({ label: documentLabelMap[key] ?? key, url });
    }
  }

  if (details.type === "INDIVIDUAL") {
    // Type guard: when type is INDIVIDUAL, details is StandardKycDetails
    const individualDetails = details as StandardKycDetails & { type: "INDIVIDUAL" };
    docs.push(
      { label: "ID front", url: individualDetails.identityDocument?.documentFrontUrl },
      { label: "ID back", url: individualDetails.identityDocument?.documentBackUrl },
      { label: "Selfie", url: individualDetails.supportingDocuments?.selfieUrl },
      { label: "Proof of address", url: individualDetails.supportingDocuments?.proofOfAddressUrl },
    );
  }

  return docs.filter((doc) => doc.url || doc.label);
};

const getApplicantName = (details: KycDetails) => {
  if (details.type === "BUSINESS") {
    const businessDetails = details as BusinessKycDetails & { type: "BUSINESS" };
    return businessDetails.legalEntityName || businessDetails.businessRegistrationNumber || "Business applicant";
  }
  const individualDetails = details as StandardKycDetails & { type: "INDIVIDUAL" };
  const name = `${individualDetails.personalInfo?.firstName ?? ""} ${individualDetails.personalInfo?.lastName ?? ""}`.trim();
  return name || "Individual applicant";
};

function PendingKycDetailsSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-40" />
      <Skeleton className="h-72" />
    </div>
  );
}

const normalizeType = (value?: string) => {
  if (!value) return undefined;
  const normalized = value.toUpperCase();
  if (normalized === "BUSINESS" || normalized === "INDIVIDUAL") return normalized;
  return undefined;
};

export function PendingKycDetailsPageClient({ kycId, type }: PendingKycDetailsPageClientProps) {
  const resolvedType = normalizeType(type);
  const { data, error, isLoading } = useKycDetails(kycId, resolvedType);
  const approveKyc = useApproveKyc(kycId);
  const rejectKyc = useRejectKyc(kycId);
  const reviewStep = useReviewKycStep(kycId);

  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedTier, setSelectedTier] = useState("TIER_1");
  const [activeStep, setActiveStep] = useState<string | null>(null);

  const details = data;

  const defaultTier = useMemo(() => {
    if (!details) return "TIER_1";
    return details.type === "BUSINESS" ? "TIER_3" : "TIER_1";
  }, [details]);

  const complianceSteps = useMemo(() => (details ? buildComplianceSteps(details) : []), [details]);
  const documents = useMemo(() => (details ? buildDocuments(details) : []), [details]);

  if (isLoading && !details) {
    return <PendingKycDetailsSkeleton />;
  }

  if (error || !details) {
    return (
      <div className="@container/main flex flex-col gap-4 md:gap-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to load KYC details</AlertTitle>
          <AlertDescription>We ran into an error while fetching this record.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const isVerified = details.overallStatus === "VERIFIED";
  const isRejected = details.overallStatus === "REJECTED";
  // Show approve button if not explicitly verified (has reviewInfo) or rejected
  // This allows showing the button even when all steps are completed but not yet explicitly approved
  const hasExplicitReview = !!details.reviewInfo?.reviewedAt;
  const canReview = (!isVerified || !hasExplicitReview) && !isRejected;

  const overallProgress = getProgressPercent(details);

  const handleApprove = () => {
    approveKyc.mutate(
      {
        tier: selectedTier,
        notes: reviewNotes.trim() ? reviewNotes.trim() : undefined,
        type: details.type,
      },
      {
        onSuccess: () => {
          setApproveDialogOpen(false);
          setReviewNotes("");
          setSelectedTier(defaultTier);
        },
      },
    );
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) return;
    rejectKyc.mutate(
      {
        reason: rejectionReason.trim(),
        notes: reviewNotes.trim() ? reviewNotes.trim() : undefined,
        type: details.type,
      },
      {
        onSuccess: () => {
          setRejectDialogOpen(false);
          setRejectionReason("");
          setReviewNotes("");
        },
      },
    );
  };

  const handleStepApprove = async (stepKey: string) => {
    setActiveStep(stepKey);
    try {
      await reviewStep.mutateAsync({
        step: stepKey,
        status: "COMPLETED",
        type: details.type,
      });
    } finally {
      setActiveStep(null);
    }
  };

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold">{getApplicantName(details)}</h1>
            <p className="text-sm text-muted-foreground">
              KYC ID: {kycId} • {details.type === "BUSINESS" ? "Business" : "Individual"}
            </p>
          </div>
          <Badge
            variant="outline"
            className={`px-3 py-1 text-xs font-semibold ${statusStyles[getStatusKey(details.overallStatus)] ?? "border-muted-foreground/30 text-muted-foreground"}`}
          >
            {getStatusLabel(details.overallStatus)}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-muted-foreground" />
            Verification Status
          </CardTitle>
          <CardDescription>Overall progress: {overallProgress}%</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Overall Progress</span>
              <span>{overallProgress}%</span>
            </div>
            <Progress value={overallProgress} />
          </div>
          {canReview && (
            <div className="flex flex-wrap items-center gap-2">
              <Dialog open={approveDialogOpen} onOpenChange={(open) => {
                setApproveDialogOpen(open);
                if (open) setSelectedTier(defaultTier);
              }}>
                <DialogTrigger asChild>
                  <Button size="sm" className="flex items-center gap-2" disabled={approveKyc.isPending}>
                    <Check className="size-4" />
                    Approve KYC
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Approve KYC</DialogTitle>
                    <DialogDescription>
                      Approving will double check all compliance steps and mark them as completed.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="tier">KYC Tier</Label>
                      <Select value={selectedTier} onValueChange={setSelectedTier}>
                        <SelectTrigger id="tier">
                          <SelectValue placeholder="Select tier" />
                        </SelectTrigger>
                        <SelectContent>
                          {kycTierOptions.map((tier) => (
                            <SelectItem key={tier} value={tier}>
                              {tier.replace("_", " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="review-notes">Review notes</Label>
                      <Textarea
                        id="review-notes"
                        placeholder="Optional notes for this approval..."
                        value={reviewNotes}
                        onChange={(event) => setReviewNotes(event.target.value)}
                        rows={4}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setApproveDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleApprove} disabled={approveKyc.isPending}>
                      {approveKyc.isPending ? "Approving..." : "Approve"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="sm" className="flex items-center gap-2" disabled={rejectKyc.isPending}>
                    Reject KYC
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reject KYC</DialogTitle>
                    <DialogDescription>
                      Provide a clear reason for rejecting this KYC submission.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="rejection-reason">Rejection reason</Label>
                      <Textarea
                        id="rejection-reason"
                        placeholder="Reason for rejection..."
                        value={rejectionReason}
                        onChange={(event) => setRejectionReason(event.target.value)}
                        rows={4}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reject-notes">Review notes</Label>
                      <Textarea
                        id="reject-notes"
                        placeholder="Optional notes for this rejection..."
                        value={reviewNotes}
                        onChange={(event) => setReviewNotes(event.target.value)}
                        rows={3}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleReject}
                      disabled={rejectKyc.isPending || !rejectionReason.trim()}
                    >
                      {rejectKyc.isPending ? "Rejecting..." : "Reject"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}
          {isVerified && hasExplicitReview && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>This KYC submission is verified.</AlertDescription>
            </Alert>
          )}
          {isRejected && details.reviewInfo?.rejectionReason && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>Rejection reason: {details.reviewInfo.rejectionReason}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="verification" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="verification" className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Verification
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="details" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Details
          </TabsTrigger>
        </TabsList>

        <TabsContent value="verification" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" />
                Verification Progress
              </CardTitle>
              <CardDescription>Review and approve individual compliance steps.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {complianceSteps.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>No compliance steps available</AlertTitle>
                  <AlertDescription>
                    This KYC record does not include step-level verification data yet.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-3">
                  {complianceSteps.map((step) => {
                    const status = mapStepStatus(step.status);
                    const isCompleted = status === "completed";
                    return (
                      <div key={step.key} className="flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{step.title}</span>
                            <Badge
                              variant="outline"
                              className={`px-2 text-xs font-medium ${statusStyles[status] ?? ""}`}
                            >
                              {status.replace("_", " ")}
                            </Badge>
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {step.completedAt ? `Completed: ${formatDateTime(step.completedAt)}` : "Awaiting review"}
                          </div>
                          {typeof step.riskScore === "number" && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              Risk score: {step.riskScore}
                            </div>
                          )}
                        </div>
                        {canReview && (
                          <Button
                            size="sm"
                            variant={isCompleted ? "outline" : "default"}
                            onClick={() => handleStepApprove(step.key)}
                            disabled={isCompleted || reviewStep.isPending}
                          >
                            {activeStep === step.key && reviewStep.isPending ? "Approving..." : isCompleted ? "Approved" : "Approve step"}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
            <CardFooter className="text-xs text-muted-foreground">
              Complete all steps before final approval.
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <Card>
            <CardHeader>
            <CardTitle>Documents</CardTitle>
              <CardDescription>Submitted identity and business documents.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {documents.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>No documents available</AlertTitle>
                  <AlertDescription>
                    There are no document files attached to this record.
                  </AlertDescription>
                </Alert>
              ) : (
                documents.map((doc) => (
                  <div key={doc.label} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                    <div>
                      <div className="font-medium">{doc.label}</div>
                      <div className="text-xs text-muted-foreground">
                        {doc.url ? "Provided" : "Missing"}
                      </div>
                    </div>
                    {doc.url && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={doc.url} target="_blank" rel="noreferrer">
                          View
                        </a>
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Application Details</CardTitle>
              <CardDescription>Submitted identity, address, and review metadata.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 text-sm">
              {details.type === "BUSINESS" ? (
                (() => {
                  const businessDetails = details as BusinessKycDetails & { type: "BUSINESS" };
                  return (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Legal name</div>
                        <div>{businessDetails.legalEntityName || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Registration number</div>
                        <div>{businessDetails.businessRegistrationNumber || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Business type</div>
                        <div>{businessDetails.businessType || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Tax ID</div>
                        <div>{businessDetails.taxIdentificationNumber || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Contact email</div>
                        <div>{businessDetails.contactEmail || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Contact phone</div>
                        <div>{businessDetails.contactPhoneNumber || "-"}</div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Registered address</div>
                        <div>{businessDetails.registeredAddress || "-"}</div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Operational address</div>
                        <div>{businessDetails.operationalAddress || "-"}</div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Source of funds</div>
                        <div>{businessDetails.sourceOfFunds || "-"}</div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                (() => {
                  const individualDetails = details as StandardKycDetails & { type: "INDIVIDUAL" };
                  return (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">First name</div>
                        <div>{individualDetails.personalInfo?.firstName || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Last name</div>
                        <div>{individualDetails.personalInfo?.lastName || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Nationality</div>
                        <div>{individualDetails.personalInfo?.nationality || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Date of birth</div>
                        <div>{individualDetails.personalInfo?.dateOfBirth ? formatDate(individualDetails.personalInfo.dateOfBirth) : "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">ID type</div>
                        <div>{individualDetails.identityDocument?.idType || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">ID number</div>
                        <div>{individualDetails.identityDocument?.idNumber || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Address</div>
                        <div>{individualDetails.addressInfo?.address || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">City</div>
                        <div>{individualDetails.addressInfo?.city || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Country</div>
                        <div>{individualDetails.addressInfo?.country || "-"}</div>
                      </div>
                    </div>
                  );
                })()
              )}

              <div className="border-t pt-4">
                <div className="text-xs font-semibold uppercase text-muted-foreground">Review info</div>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="text-xs text-muted-foreground">Submitted</div>
                    <div>
                      {formatDateTime(
                        details.reviewInfo?.submittedAt ??
                          ("submittedAt" in details ? details.submittedAt : null),
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Reviewed</div>
                    <div>
                      {formatDateTime(
                        details.reviewInfo?.reviewedAt ??
                          ("reviewedAt" in details ? details.reviewedAt : null),
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Reviewed by</div>
                    <div>
                      {details.reviewInfo?.reviewedBy ||
                        ("reviewedBy" in details ? details.reviewedBy : null) ||
                        "-"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Rejection reason</div>
                    <div>
                      {details.reviewInfo?.rejectionReason ||
                        ("rejectionReason" in details ? details.rejectionReason : null) ||
                        "-"}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
