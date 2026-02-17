"use client";

import { useState } from "react";
import {
  Shield,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  User,
  Building2,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApproveRejectKyc, useReviewStep } from "@/hooks/frontend/use-kyc";
import type { KycDetails } from "@/services/frontend/kyc.service";
import type { ApprovedVerification } from "../../_components/schema";
import type { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { ComplianceTracker } from "./compliance-tracker";
import { DocumentStatus } from "./document-status";

interface KYCVerificationDetailsClientProps {
  verification: ApprovedVerification | PendingVerification;
  kycDetails: KycDetails;
}

export function KYCVerificationDetailsClient({
  verification,
  kycDetails,
}: KYCVerificationDetailsClientProps) {
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedTier, setSelectedTier] = useState<string>(
    verification.type === "BUSINESS" ? "TIER_2" : "TIER_1"
  );

  const approveRejectMutation = useApproveRejectKyc();
  const reviewStepMutation = useReviewStep();

  const handleApprove = () => {
    approveRejectMutation.mutate(
      {
        verificationId: verification.id,
        decision: {
          approved: true,
          tier: selectedTier,
          reviewNotes: reviewNotes || undefined,
        },
        type: verification.type,
      },
      {
        onSuccess: () => {
          setApproveDialogOpen(false);
          setReviewNotes("");
          setSelectedTier(verification.type === "BUSINESS" ? "TIER_2" : "TIER_1");
        },
      }
    );
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      return;
    }
    approveRejectMutation.mutate(
      {
        verificationId: verification.id,
        decision: {
          approved: false,
          reason: rejectionReason,
          reviewNotes: reviewNotes || undefined,
        },
        type: verification.type,
      },
      {
        onSuccess: () => {
          setRejectDialogOpen(false);
          setRejectionReason("");
          setReviewNotes("");
        },
      }
    );
  };

  // Transform verification steps for compliance tracker
  const complianceSteps = kycDetails.verificationSteps
    ? Object.entries(kycDetails.verificationSteps).map(([key, step]: [string, any], index) => ({
        step: index + 1,
        stepKey: key, // Include the backend step key
        title: step.title || key,
        description: step.description || "",
        status: mapStatus(step.status),
        rejectionReason: step.rejectionReason || undefined,
      }))
    : [];

  // Transform documents
  const documents = kycDetails.documents
    ? Object.entries(kycDetails.documents).flatMap(([category, docs]: [string, any]) => {
        if (typeof docs === "object" && docs !== null) {
          return Object.entries(docs).map(([docName, url]: [string, any]) => ({
            name: docName,
            status: "pending" as const,
            uploadedAt: kycDetails.timestamps?.submittedAt || new Date().toISOString(),
            url: typeof url === "string" ? url : undefined,
          }));
        }
        return [];
      })
    : [];

  const isVerified = kycDetails.overallStatus === "VERIFIED";
  const isRejected = kycDetails.overallStatus === "REJECTED";
  const canApprove = !isVerified && !isRejected;

  return (
    <div className="flex flex-col gap-6">
      {/* Status Overview Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(kycDetails.overallStatus)}
                Verification Status
              </CardTitle>
              <CardDescription>
                Overall progress: {kycDetails.overallProgress}%
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  isVerified
                    ? "default"
                    : isRejected
                      ? "destructive"
                      : "secondary"
                }
              >
                {kycDetails.overallStatus}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Progress</span>
                <span>{kycDetails.overallProgress}%</span>
              </div>
              <Progress value={kycDetails.overallProgress} />
            </div>
            {canApprove && (
              <div className="flex items-center gap-2 pt-2">
                <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="default"
                      className="flex items-center gap-2"
                      disabled={approveRejectMutation.isPending}
                    >
                      <Check className="h-4 w-4" />
                      Approve KYC
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Approve KYC Verification</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to approve this KYC verification?
                        This action will mark the verification as verified.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="tier">KYC Tier <span className="text-red-500">*</span></Label>
                        <Select
                          value={selectedTier}
                          onValueChange={setSelectedTier}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select KYC tier" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="TIER_1">Tier 1 - Basic</SelectItem>
                            <SelectItem value="TIER_2">Tier 2 - Enhanced</SelectItem>
                            <SelectItem value="TIER_3">Tier 3 - Premium</SelectItem>
                            <SelectItem value="TIER_4">Tier 4</SelectItem>
                            <SelectItem value="TIER_5">Tier 5</SelectItem>
                            <SelectItem value="TIER_6">Tier 6</SelectItem>
                            <SelectItem value="TIER_7">Tier 7</SelectItem>
                            <SelectItem value="TIER_8">Tier 8</SelectItem>
                            <SelectItem value="TIER_9">Tier 9</SelectItem>
                            <SelectItem value="TIER_10">Tier 10</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Select the KYC tier level to assign to this user
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="review-notes">Review Notes (Optional)</Label>
                        <Textarea
                          id="review-notes"
                          placeholder="Add any notes about this approval..."
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          rows={4}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setApproveDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleApprove}
                        disabled={approveRejectMutation.isPending}
                      >
                        {approveRejectMutation.isPending ? "Approving..." : "Approve"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="destructive"
                      className="flex items-center gap-2"
                      disabled={approveRejectMutation.isPending}
                    >
                      <X className="h-4 w-4" />
                      Reject KYC
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reject KYC Verification</DialogTitle>
                      <DialogDescription>
                        Please provide a reason for rejecting this KYC verification.
                        This action cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="rejection-reason">
                          Rejection Reason <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                          id="rejection-reason"
                          placeholder="Enter the reason for rejection..."
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          rows={4}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="review-notes-reject">Review Notes (Optional)</Label>
                        <Textarea
                          id="review-notes-reject"
                          placeholder="Add any additional notes..."
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          rows={3}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setRejectDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleReject}
                        disabled={approveRejectMutation.isPending || !rejectionReason.trim()}
                      >
                        {approveRejectMutation.isPending ? "Rejecting..." : "Reject"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            )}
            {isVerified && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  This KYC verification has been approved and verified.
                </AlertDescription>
              </Alert>
            )}
            {isRejected && kycDetails.rejection && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Rejection Reason:</strong> {kycDetails.rejection.reason}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="verification" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="verification" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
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
          <ComplianceTracker
            steps={complianceSteps}
            verificationId={verification.id}
            onStepReview={async (params) => {
              await reviewStepMutation.mutateAsync({
                ...params,
                type: verification.type,
              });
            }}
          />
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <DocumentStatus documents={documents} />
        </TabsContent>

        <TabsContent value="details" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {verification.type === "BUSINESS" ? (
                  <Building2 className="h-5 w-5" />
                ) : (
                  <User className="h-5 w-5" />
                )}
                Application Details
              </CardTitle>
              <CardDescription>
                Complete information submitted for KYC verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {verification.type === "BUSINESS" && kycDetails.businessInformation ? (
                <BusinessDetails kycDetails={kycDetails} />
              ) : (
                <IndividualDetails kycDetails={kycDetails} />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function getStatusIcon(status: string) {
  switch (status) {
    case "VERIFIED":
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    case "REJECTED":
      return <AlertCircle className="h-5 w-5 text-red-500" />;
    case "IN_PROGRESS":
      return <Clock className="h-5 w-5 text-blue-500 animate-pulse" />;
    default:
      return <Clock className="h-5 w-5 text-gray-500" />;
  }
}

function mapStatus(status: string): "pending" | "in_progress" | "completed" | "failed" {
  const upperStatus = status.toUpperCase();
  if (upperStatus === "PENDING") return "pending";
  if (upperStatus === "IN_PROGRESS" || upperStatus === "INPROGRESS") return "in_progress";
  if (upperStatus === "COMPLETED" || upperStatus === "VERIFIED") return "completed";
  if (upperStatus === "FAILED" || upperStatus === "REJECTED") return "failed";
  return "pending";
}

function BusinessDetails({ kycDetails }: { kycDetails: KycDetails }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <span className="font-medium">Account Type:</span>{" "}
          <span className="flex items-center gap-1">
            <Building2 className="h-3 w-3" />
            Business
          </span>
        </div>
        <div>
          <span className="font-medium">Legal Entity Name:</span>{" "}
          {kycDetails.businessInformation?.legalEntityName || "N/A"}
        </div>
        <div>
          <span className="font-medium">Registration Number:</span>{" "}
          {kycDetails.businessInformation?.businessRegistrationNumber || "N/A"}
        </div>
        <div>
          <span className="font-medium">Business Type:</span>{" "}
          {kycDetails.businessInformation?.businessType || "N/A"}
        </div>
        <div>
          <span className="font-medium">Tax ID (TIN):</span>{" "}
          {kycDetails.businessInformation?.taxIdentificationNumber || "N/A"}
        </div>
        <div>
          <span className="font-medium">Contact Email:</span>{" "}
          {kycDetails.businessInformation?.contactEmail || "N/A"}
        </div>
        <div>
          <span className="font-medium">Contact Phone:</span>{" "}
          {kycDetails.businessInformation?.contactPhoneNumber || "N/A"}
        </div>
        <div>
          <span className="font-medium">Source of Funds:</span>{" "}
          {kycDetails.businessInformation?.sourceOfFunds || "N/A"}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div>
          <span className="font-medium">Registered Address:</span>
          <p className="text-muted-foreground text-sm mt-1">
            {kycDetails.businessInformation?.registeredAddress || "N/A"}
          </p>
        </div>
        {kycDetails.businessInformation?.operationalAddress && (
          <div>
            <span className="font-medium">Operational Address:</span>
            <p className="text-muted-foreground text-sm mt-1">
              {kycDetails.businessInformation.operationalAddress}
            </p>
          </div>
        )}
      </div>
      {kycDetails.representative && (
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-medium mb-2">Representative Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Name:</span>{" "}
              {kycDetails.representative.name || "N/A"}
            </div>
            <div>
              <span className="font-medium">Position:</span>{" "}
              {kycDetails.representative.position || "N/A"}
            </div>
            <div>
              <span className="font-medium">ID Type:</span>{" "}
              {kycDetails.representative.idType || "N/A"}
            </div>
            <div>
              <span className="font-medium">ID Number:</span>{" "}
              {kycDetails.representative.idNumber || "N/A"}
            </div>
          </div>
        </div>
      )}
      {kycDetails.personnel && (
        <div className="mt-4 pt-4 border-t space-y-4">
          {kycDetails.personnel.directors && kycDetails.personnel.directors.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">
                Directors ({kycDetails.personnel.directors.length})
              </h4>
              <div className="space-y-2">
                {kycDetails.personnel.directors.map((director, idx) => (
                  <div key={idx} className="text-sm p-2 bg-muted rounded">
                    <div>
                      <span className="font-medium">Name:</span> {director.fullName}
                    </div>
                    <div>
                      <span className="font-medium">Position:</span> {director.position}
                    </div>
                    <div>
                      <span className="font-medium">ID:</span> {director.idType} -{" "}
                      {director.idNumber}
                    </div>
                    {director.nationality && (
                      <div>
                        <span className="font-medium">Nationality:</span> {director.nationality}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {kycDetails.personnel.shareholders &&
            kycDetails.personnel.shareholders.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">
                  Shareholders ({kycDetails.personnel.shareholders.length})
                </h4>
                <div className="space-y-2">
                  {kycDetails.personnel.shareholders.map((shareholder, idx) => (
                    <div key={idx} className="text-sm p-2 bg-muted rounded">
                      <div>
                        <span className="font-medium">Name:</span> {shareholder.fullName}
                      </div>
                      <div>
                        <span className="font-medium">Ownership:</span>{" "}
                        {shareholder.ownershipPercentage}%
                      </div>
                      <div>
                        <span className="font-medium">Type:</span> {shareholder.shareholderType}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}
    </>
  );
}

function IndividualDetails({ kycDetails }: { kycDetails: KycDetails }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
      <div>
        <span className="font-medium">Account Type:</span>{" "}
        <span className="flex items-center gap-1">
          <User className="h-3 w-3" />
          Individual
        </span>
      </div>
      <div>
        <span className="font-medium">Name:</span>{" "}
        {kycDetails.personalInfo
          ? `${kycDetails.personalInfo.firstName} ${kycDetails.personalInfo.lastName}`
          : "N/A"}
      </div>
      <div>
        <span className="font-medium">Email:</span>{" "}
        {kycDetails.user?.email || "N/A"}
      </div>
      <div>
        <span className="font-medium">Date of Birth:</span>{" "}
        {kycDetails.personalInfo?.dateOfBirth
          ? new Date(kycDetails.personalInfo.dateOfBirth).toLocaleDateString()
          : "N/A"}
      </div>
      <div>
        <span className="font-medium">Nationality:</span>{" "}
        {kycDetails.personalInfo?.nationality || "N/A"}
      </div>
      <div>
        <span className="font-medium">ID Type:</span>{" "}
        {kycDetails.documentInfo?.idType || "N/A"}
      </div>
      <div>
        <span className="font-medium">ID Number:</span>{" "}
        {kycDetails.documentInfo?.idNumber || "N/A"}
      </div>
      <div>
        <span className="font-medium">Address:</span>{" "}
        {kycDetails.addressInfo
          ? `${kycDetails.addressInfo.address}, ${kycDetails.addressInfo.city}, ${kycDetails.addressInfo.country}`
          : "N/A"}
      </div>
    </div>
  );
}

