"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  Shield,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  User,
  Building2,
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

import {
  ComplianceTracker,
  DocumentStatus,
} from "./compliance-tracker";
import { type ComplianceStep } from "../../_components/schema";

// User type matching the API response from /auth/me
interface UserDetails {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  kycStatus?: string | null;
  type?: string;
  profileImage?: { url?: string };
  [key: string]: any; // Allow other fields
}

interface KYCVerificationClientProps {
  user: UserDetails;
  kycStatus: "in_progress" | "under_review" | "approved" | "rejected";
  complianceSteps?: any[];
  documents?: any[];
  submittedAt?: number;
  kycData?: any; // Full KYC data from API for Details tab
}

export function KYCVerificationClient({ 
  user, 
  kycStatus, 
  complianceSteps: initialComplianceSteps = [],
  documents: initialDocuments = [],
  submittedAt,
  kycData,
}: KYCVerificationClientProps) {
  const router = useRouter();
  const [submittedDate, setSubmittedDate] = useState<string>("");

  // Handle resubmission success - refresh the page to get updated data
  const handleResubmissionSuccess = () => {
    router.refresh();
  };

  // Only set date on client to avoid hydration mismatch
  useEffect(() => {
    if (submittedAt) {
      const date = new Date(submittedAt);
      const formattedDate = date.toISOString().split('T')[0].split('-').reverse().join('/');
      setSubmittedDate(formattedDate);
    } else {
      // Fallback to today's date if no submission date available
      const today = new Date();
      const formattedDate = today.toISOString().split('T')[0].split('-').reverse().join('/');
      setSubmittedDate(formattedDate);
    }
  }, [submittedAt]);

  // Check for failed steps
  const failedSteps = initialComplianceSteps.filter((step: any) => step.status === "failed");
  const hasFailedSteps = failedSteps.length > 0;

  // Transform API compliance steps to component format
  const complianceSteps: ComplianceStep[] = initialComplianceSteps.length > 0
    ? initialComplianceSteps.map((step: any) => ({
        step: step.step,
        title: step.title,
        description: step.description,
        status: step.status as "pending" | "in_progress" | "completed" | "failed",
        rejectionReason: step.rejectionReason || undefined,
      }))
    : [
        // Fallback to mock data if API returns empty
        {
          step: 1,
          title: "Document Validation",
          description:
            "All uploaded IDs and documents must be verified for authenticity using a KYC/ID verification API or manual compliance review.",
          status:
            kycStatus === "in_progress"
              ? "in_progress"
              : "completed",
        },
        {
          step: 2,
          title: "Face Match Verification",
          description:
            "AI-powered face-matching or liveness detection for selfie validation.",
          status:
            kycStatus === "in_progress"
              ? "pending"
              : "completed",
        },
        {
          step: 3,
          title: "Sanctions & PEP Screening",
          description:
            "Users screened against global sanctions and politically exposed person lists.",
          status:
            kycStatus === "in_progress"
              ? "pending"
              : kycStatus === "under_review"
                ? "in_progress"
                : "completed",
        },
        {
          step: 4,
          title: "Proof of Address Validation",
          description: "Automated or manual verification of address documents.",
          status:
            kycStatus === "in_progress"
              ? "pending"
              : kycStatus === "under_review"
                ? "in_progress"
                : "completed",
        },
        {
          step: 5,
          title: "Risk Scoring",
          description:
            "Assign low, medium, or high risk score for each user based on KYC data and screening.",
          status:
            kycStatus === "in_progress"
              ? "pending"
              : kycStatus === "under_review"
                ? "in_progress"
                : "completed",
        },
        {
          step: 6,
          title: "Approval & Audit Trail",
          description:
            "Compliance team approves verified accounts and maintains audit logs for regulators.",
          status:
            kycStatus === "approved"
              ? "completed"
              : kycStatus === "under_review"
                ? "in_progress"
                : "pending",
        },
      ];

  // Transform API documents to component format
  const documentStatus = initialDocuments.length > 0
    ? initialDocuments.map((doc: any) => ({
        name: doc.name || doc.documentName || "Unknown Document",
        status: (doc.status || "pending") as "pending" | "verified" | "rejected",
        uploadedAt: doc.uploadedAt ? new Date(doc.uploadedAt).toISOString() : new Date().toISOString(),
        verifiedAt: doc.verifiedAt ? new Date(doc.verifiedAt).toISOString() : undefined,
        rejectionReason: doc.rejectionReason || undefined,
        url: doc.url || doc.documentUrl || undefined,
      }))
    : [
        // Fallback to mock data if API returns empty
        {
          name: "National ID",
          status: (kycStatus === "approved" ? "verified" : "pending") as "pending" | "verified",
          uploadedAt: "2024-01-15T10:00:00Z",
          verifiedAt: kycStatus === "approved" ? "2024-01-16T14:30:00Z" : undefined,
        },
        {
          name: "Proof of Address",
          status: (kycStatus === "approved" ? "verified" : "pending") as "pending" | "verified",
          uploadedAt: "2024-01-15T10:05:00Z",
          verifiedAt: kycStatus === "approved" ? "2024-01-16T14:35:00Z" : undefined,
        },
        {
          name: "Selfie Verification",
          status: (kycStatus === "approved" ? "verified" : "pending") as "pending" | "verified",
          uploadedAt: "2024-01-15T10:10:00Z",
          verifiedAt: kycStatus === "approved" ? "2024-01-16T14:40:00Z" : undefined,
        },
      ];
  //   switch (kycStatus) {
  //     case "in_progress":
  //       return (
  //         <Badge variant="secondary" className="bg-blue-100 text-blue-800">
  //           In Progress
  //         </Badge>
  //       );
  //     case "under_review":
  //       return (
  //         <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
  //           Under Review
  //         </Badge>
  //       );
  //     case "approved":
  //       return (
  //         <Badge variant="default" className="bg-green-100 text-green-800">
  //           Approved
  //         </Badge>
  //       );
  //     case "rejected":
  //       return <Badge variant="destructive">Rejected</Badge>;
  //     default:
  //       return <Badge variant="outline">Unknown</Badge>;
  //   }
  // };

  const getStatusIcon = () => {
    switch (kycStatus) {
      case "in_progress":
        return <Clock className="h-5 w-5 text-primary animate-pulse" />;
      case "under_review":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "approved":
        return <CheckCircle className="h-5 w-5 text-secondary/80" />;
      case "rejected":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <FileText className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="@container/main flex flex-col gap-6">
      {/* Page Header */}
      <div className="mx-6 mt-4 text-center">
        <h1 className="text-2xl font-bold">KYC Verification Status</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track the progress of your Know Your Customer verification
        </p>
        {user && (
          <p className="text-xs text-muted-foreground mt-2">
            Account: {user.email}
          </p>
        )}
      </div>

      {/* Failed Steps Alert */}
      {hasFailedSteps && (
        <div className="flex justify-center px-6">
          <Alert variant="destructive" className="max-w-3xl w-full">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-semibold">
                  Verification Failed - Action Required
                </p>
                <p className="text-sm">
                  {failedSteps.length === 1 
                    ? "One verification step has failed. Please review the details below and take appropriate action."
                    : `${failedSteps.length} verification steps have failed. Please review each failed step below and take appropriate action.`}
                </p>
                <div className="space-y-1 mt-2">
                  {failedSteps.map((step: any) => (
                    <div key={step.step} className="text-sm">
                      <span className="font-medium">• {step.title}:</span>{" "}
                      <span className="text-muted-foreground">
                        {step.rejectionReason || "See details in the Verification tab"}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs mt-2 text-muted-foreground">
                  Contact our compliance team at compliance@sghs.gh for assistance.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Status Overview */}
      <div className="flex justify-center">
        <Card className={`w-full max-w-3xl ${hasFailedSteps ? 'border-red-200 dark:border-red-900/50' : ''}`}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              {getStatusIcon()}
              Verification Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="text-center p-3 bg-primary/10 dark:bg-primary/20 rounded-lg">
                <Clock className="h-6 w-6 text-primary mx-auto mb-1.5" />
                <h3 className="text-sm font-medium">Submitted</h3>
                <p className="text-xs text-muted-foreground">
                  {submittedDate || "Loading..."}
                </p>
              </div>
              <div className="text-center p-3 bg-primary/10 dark:bg-primary/20 rounded-lg">
                <AlertCircle className="h-6 w-6 text-primary mx-auto mb-1.5" />
                <h3 className="font-medium text-sm">Review</h3>
                <p className="text-xs text-muted-foreground">
                  {kycStatus === "under_review" ? "In Progress" : "Pending"}
                </p>
              </div>
              <div className="text-center p-3 bg-primary/10 dark:bg-primary/20 rounded-lg">
                <CheckCircle className="h-6 w-6 text-primary mx-auto mb-1.5" />
                <h3 className="font-medium text-sm">Approval</h3>
                <p className="text-xs text-muted-foreground">
                  {kycStatus === "approved" ? "Completed" : "Passed"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex justify-center px-6 pb-6">
        <div className="w-full max-w-3xl">
          <Tabs defaultValue="status" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 flex-shrink-0">
              <TabsTrigger value="status" className="flex items-center gap-2 text-xs">
                <Shield className="h-3.5 w-3.5" />
                Verification
              </TabsTrigger>
              <TabsTrigger value="documents" className="flex items-center gap-2 text-xs">
                <FileText className="h-3.5 w-3.5" />
                Documents
              </TabsTrigger>
              <TabsTrigger value="details" className="flex items-center gap-2 text-xs">
                <User className="h-3.5 w-3.5" />
                Details
              </TabsTrigger>
            </TabsList>

            <TabsContent value="status" className="flex-1 min-h-0 overflow-y-auto mt-4">
              <ComplianceTracker
                steps={complianceSteps}
                currentStep={
                  kycStatus === "in_progress"
                    ? 1
                    : kycStatus === "under_review"
                      ? 3
                      : 6
                }
                userType={user.type as "INDIVIDUAL" | "BUSINESS"}
                onResubmissionSuccess={handleResubmissionSuccess}
                existingKycData={kycData}
              />
            </TabsContent>

            <TabsContent value="documents" className="flex-1 min-h-0 overflow-y-auto mt-4">
              <DocumentStatus
                documents={documentStatus}
                userType={user.type as "INDIVIDUAL" | "BUSINESS"}
                onResubmissionSuccess={handleResubmissionSuccess}
              />
            </TabsContent>

            <TabsContent value="details" className="flex-1 min-h-0 overflow-y-auto mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Application Details
                  </CardTitle>
                  <CardDescription>
                    Review your submitted KYC application information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {user.type === "BUSINESS" && kycData?.businessInformation ? (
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
                          {kycData.businessInformation.legalEntityName || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Registration Number:</span>{" "}
                          {kycData.businessInformation.businessRegistrationNumber || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Business Type:</span>{" "}
                          {kycData.businessInformation.businessType || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Tax ID (TIN):</span>{" "}
                          {kycData.businessInformation.taxIdentificationNumber || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Contact Email:</span>{" "}
                          {kycData.businessInformation.contactEmail || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Contact Phone:</span>{" "}
                          {kycData.businessInformation.contactPhoneNumber || "N/A"}
                        </div>
                        <div>
                          <span className="font-medium">Source of Funds:</span>{" "}
                          {kycData.businessInformation.sourceOfFunds || "N/A"}
                        </div>
                      </div>
                      <div className="mt-4 space-y-2">
                        <div>
                          <span className="font-medium">Registered Address:</span>
                          <p className="text-muted-foreground text-sm mt-1">
                            {kycData.businessInformation.registeredAddress || "N/A"}
                          </p>
                        </div>
                        {kycData.businessInformation.operationalAddress && (
                          <div>
                            <span className="font-medium">Operational Address:</span>
                            <p className="text-muted-foreground text-sm mt-1">
                              {kycData.businessInformation.operationalAddress}
                            </p>
                          </div>
                        )}
                      </div>
                      {kycData.representative && (
                        <div className="mt-4 pt-4 border-t">
                          <h4 className="font-medium mb-2">Representative Information</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Name:</span>{" "}
                              {kycData.representative.name || "N/A"}
                            </div>
                            <div>
                              <span className="font-medium">Position:</span>{" "}
                              {kycData.representative.position || "N/A"}
                            </div>
                            <div>
                              <span className="font-medium">ID Type:</span>{" "}
                              {kycData.representative.idType || "N/A"}
                            </div>
                            <div>
                              <span className="font-medium">ID Number:</span>{" "}
                              {kycData.representative.idNumber || "N/A"}
                            </div>
                          </div>
                        </div>
                      )}
                      {kycData.personnel && (
                        <div className="mt-4 pt-4 border-t space-y-4">
                          {kycData.personnel.directors && kycData.personnel.directors.length > 0 && (
                            <div>
                              <h4 className="font-medium mb-2">Directors ({kycData.personnel.directors.length})</h4>
                              <div className="space-y-2">
                                {kycData.personnel.directors.map((director: any, idx: number) => (
                                  <div key={idx} className="text-sm p-2 bg-muted rounded">
                                    <div><span className="font-medium">Name:</span> {director.fullName}</div>
                                    <div><span className="font-medium">Position:</span> {director.position}</div>
                                    <div><span className="font-medium">ID:</span> {director.idType} - {director.idNumber}</div>
                                    {director.nationality && <div><span className="font-medium">Nationality:</span> {director.nationality}</div>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {kycData.personnel.shareholders && kycData.personnel.shareholders.length > 0 && (
                            <div>
                              <h4 className="font-medium mb-2">Shareholders ({kycData.personnel.shareholders.length})</h4>
                              <div className="space-y-2">
                                {kycData.personnel.shareholders.map((shareholder: any, idx: number) => (
                                  <div key={idx} className="text-sm p-2 bg-muted rounded">
                                    <div><span className="font-medium">Name:</span> {shareholder.fullName}</div>
                                    <div><span className="font-medium">Ownership:</span> {shareholder.ownershipPercentage}%</div>
                                    <div><span className="font-medium">Type:</span> {shareholder.shareholderType}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {kycData.personnel.authorizedSignatories && kycData.personnel.authorizedSignatories.length > 0 && (
                            <div>
                              <h4 className="font-medium mb-2">Authorized Signatories ({kycData.personnel.authorizedSignatories.length})</h4>
                              <div className="space-y-2">
                                {kycData.personnel.authorizedSignatories.map((signatory: any, idx: number) => (
                                  <div key={idx} className="text-sm p-2 bg-muted rounded">
                                    <div><span className="font-medium">Name:</span> {signatory.fullName}</div>
                                    <div><span className="font-medium">Position:</span> {signatory.position}</div>
                                    <div><span className="font-medium">ID:</span> {signatory.idType} - {signatory.idNumber}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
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
                        {user.firstName && user.lastName 
                          ? `${user.firstName} ${user.lastName}`
                          : user.name || "N/A"}
                      </div>
                      <div>
                        <span className="font-medium">Email:</span>{" "}
                        {user.email || "N/A"}
                      </div>
                      <div>
                        <span className="font-medium">Phone:</span>{" "}
                        {user.phone || "N/A"}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Compliance Notice */}
      <div className="flex justify-center px-6 pb-6">
        <Alert className="max-w-3xl w-full">
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Compliance Notice:</strong> sGHS operates under strict
            regulatory compliance with the Bank of Ghana (BoG) and international
            AML/CTF standards. All KYC information is encrypted and stored
            securely. For questions about the verification process, contact our
            compliance team at compliance@sghs.so.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}

