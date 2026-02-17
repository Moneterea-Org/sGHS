"use client";

import { useState } from "react";
import {
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Shield,
  UserCheck,
  ExternalLink,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import { type ComplianceStep } from "../../_components/schema";
import { 
  ResubmissionDialog, 
  ResubmissionActionType, 
  ResubmissionField 
} from "./resubmission-dialog";

interface ComplianceTrackerProps {
  steps: ComplianceStep[];
  currentStep?: number;
  userType?: "INDIVIDUAL" | "BUSINESS" | "STANDARD";
  onResubmissionSuccess?: () => void;
  existingKycData?: any; // Full KYC data for pre-populating forms
}

// Helper function to determine action type and fields for a compliance step
const getResubmissionConfig = (
  step: ComplianceStep,
  userType: "INDIVIDUAL" | "BUSINESS" | "STANDARD",
  existingKycData?: any
): {
  actionType: ResubmissionActionType;
  fields: ResubmissionField[];
} => {
  const stepTitle = step.title.toLowerCase();

  // Individual/STANDARD KYC mappings
  if (userType === "INDIVIDUAL" || userType === "STANDARD") {
    // Document Validation step
    if (
      stepTitle.includes("document validation") ||
      (stepTitle.includes("document") && !stepTitle.includes("address"))
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "ID Document Front",
            fieldName: "idDocumentFront",
            type: "file" as const,
            description: "Front side of your national ID, passport, or driver's license",
            required: true,
          },
          {
            name: "ID Document Back",
            fieldName: "idDocumentBack",
            type: "file" as const,
            description: "Back side of your ID document (if applicable)",
            required: false,
          },
        ],
      };
    }

    // Face Match Verification step
    if (stepTitle.includes("face match") || stepTitle.includes("selfie")) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Selfie Verification",
            fieldName: "selfieVerification",
            type: "file" as const,
            description: "A clear selfie photo matching your ID document",
            required: true,
          },
        ],
      };
    }

    // Address Validation step
    if (
      stepTitle.includes("proof of address") ||
      stepTitle.includes("address validation")
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Proof of Address",
            fieldName: "proofOfAddress",
            type: "file" as const,
            description:
              "Utility bill, bank statement, or tenancy agreement (dated within last 3 months)",
            required: true,
          },
        ],
      };
    }

    // Sanctions Screening, Risk Scoring, and Approval steps typically don't require resubmission
    // but we'll provide a generic fallback
    if (
      stepTitle.includes("sanctions") ||
      stepTitle.includes("pep") ||
      stepTitle.includes("risk") ||
      stepTitle.includes("approval") ||
      stepTitle.includes("audit")
    ) {
      // These steps usually don't require user resubmission, but provide a way to contact support
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Supporting Document",
            fieldName: "supportingDocument",
            type: "file" as const,
            description: "Upload any supporting documents if requested by compliance team",
            required: false,
          },
        ],
      };
    }
  }

  // Business KYC mappings
  if (userType === "BUSINESS") {
    // Directors KYC - Form fields
    if (stepTitle.includes("directors") && stepTitle.includes("kyc")) {
      const directors = existingKycData?.personnel?.directors || [];
      const fields: ResubmissionField[] = [];

      // Create form fields for each director (matching multistep-form.tsx structure)
      directors.forEach((director: any, index: number) => {
        const prefix = `directors[${index}]`;
        fields.push(
          {
            name: `Director ${index + 1} - Full Name`,
            fieldName: `${prefix}.fullName`,
            type: "text" as const,
            description: "Full legal name of the director",
            required: true,
            value: director.fullName || "",
            placeholder: "Enter full name",
          },
          {
            name: `Director ${index + 1} - Nationality`,
            fieldName: `${prefix}.nationality`,
            type: "select" as const,
            description: "Nationality of the director",
            required: true,
            value: director.nationality || "",
            options: [
              { label: "Ghana", value: "Ghana" },
              { label: "Nigeria", value: "Nigeria" },
              { label: "USA", value: "USA" },
              { label: "United Kingdom", value: "United Kingdom" },
              { label: "Kenya", value: "Kenya" },
              { label: "South Africa", value: "South Africa" },
              { label: "Togo", value: "Togo" },
              { label: "Ivory Coast", value: "Ivory Coast" },
              { label: "Burkina Faso", value: "Burkina Faso" },
              { label: "Other", value: "Other" },
            ],
          },
          {
            name: `Director ${index + 1} - ID Type`,
            fieldName: `${prefix}.idType`,
            type: "select" as const,
            description: "Type of identification document",
            required: true,
            value: director.idType || "",
            options: [
              { label: "National ID", value: "National ID" },
              { label: "Passport", value: "Passport" },
              { label: "Driver's License", value: "Driver's License" },
              { label: "Voter's ID", value: "Voter's ID" },
            ],
          },
          {
            name: `Director ${index + 1} - ID Number`,
            fieldName: `${prefix}.idNumber`,
            type: "text" as const,
            description: "Identification document number",
            required: true,
            value: director.idNumber || "",
            placeholder: "Enter ID number",
          },
          {
            name: `Director ${index + 1} - Position`,
            fieldName: `${prefix}.position`,
            type: "text" as const,
            description: "Position/role in the company",
            required: true,
            value: director.position || "",
            placeholder: "e.g., Managing Director",
          }
        );
      });

      return {
        actionType: "form" as ResubmissionActionType,
        fields,
      };
    }

    // UBO Verification - Form fields
    // UBOs are shareholders with >25% ownership, so we update shareholders array
    if (stepTitle.includes("ubo") || stepTitle.includes("beneficial owner")) {
      const shareholders = existingKycData?.personnel?.shareholders || [];
      const beneficialOwners = existingKycData?.personnel?.beneficialOwners || [];
      // UBOs are shareholders with >25% ownership or explicit beneficialOwners
      const uboList = beneficialOwners.length > 0 
        ? beneficialOwners 
        : shareholders.filter((s: any) => s.ownershipPercentage > 25);
      
      const fields: ResubmissionField[] = [];

      // Create form fields for each UBO (matching shareholders structure from multistep-form.tsx)
      uboList.forEach((ubo: any, index: number) => {
        // Use shareholders array format since UBOs are typically shareholders with >25%
        const prefix = `shareholders[${index}]`;
        fields.push(
          {
            name: `UBO ${index + 1} - Full Name`,
            fieldName: `${prefix}.fullName`,
            type: "text" as const,
            description: "Full legal name of the beneficial owner",
            required: true,
            value: ubo.fullName || "",
            placeholder: "Enter full name",
          },
          {
            name: `UBO ${index + 1} - Ownership Percentage`,
            fieldName: `${prefix}.ownershipPercentage`,
            type: "text" as const, // Using text to allow decimal values, will be converted to number on submit
            description: "Percentage of ownership (must be >25%)",
            required: true,
            value: ubo.ownershipPercentage?.toString() || "",
            placeholder: "0-100",
          },
          {
            name: `UBO ${index + 1} - Type`,
            fieldName: `${prefix}.shareholderType`,
            type: "select" as const,
            description: "Type of beneficial owner",
            required: true,
            value: ubo.shareholderType || "Individual",
            options: [
              { label: "Individual", value: "Individual" },
              { label: "Corporate", value: "Corporate" },
            ],
          }
        );
      });

      return {
        actionType: "form" as ResubmissionActionType,
        fields,
      };
    }

    // Document-based steps
    if (
      stepTitle.includes("business registration") ||
      stepTitle.includes("registration")
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Certificate of Incorporation",
            fieldName: "certificateOfIncorporation",
            type: "file" as const,
            description: "Official certificate from Registrar General",
            required: true,
          },
          {
            name: "Tax Certificate",
            fieldName: "taxCertificate",
            type: "file" as const,
            description: "Tax Identification Number certificate",
            required: true,
          },
        ],
      };
    }

    if (
      stepTitle.includes("company documents") ||
      stepTitle.includes("documents verification")
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Certificate of Incorporation",
            fieldName: "certificateOfIncorporation",
            type: "file" as const,
            description: "Official certificate from Registrar General",
            required: true,
          },
          {
            name: "Tax Certificate",
            fieldName: "taxCertificate",
            type: "file" as const,
            description: "Tax Identification Number certificate",
            required: true,
          },
          {
            name: "Articles of Association",
            fieldName: "articlesOfAssociation",
            type: "file" as const,
            description: "Company constitution or articles",
            required: false,
          },
          {
            name: "Trading License",
            fieldName: "tradingLicense",
            type: "file" as const,
            description: "Business trading license",
            required: false,
          },
          {
            name: "Sector License",
            fieldName: "sectorLicense",
            type: "file" as const,
            description: "Sector-specific license (if applicable)",
            required: false,
          },
        ],
      };
    }

    if (
      stepTitle.includes("business address") ||
      stepTitle.includes("address verification")
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Proof of Business Address",
            fieldName: "proofOfAddress",
            type: "file" as const,
            description:
              "Utility bill or bank statement showing business address",
            required: true,
          },
          {
            name: "Utility Bill",
            fieldName: "utilityBill",
            type: "file" as const,
            description: "Utility bill for business address",
            required: false,
          },
        ],
      };
    }

    if (
      stepTitle.includes("representative") ||
      stepTitle.includes("authorized")
    ) {
      return {
        actionType: "document" as ResubmissionActionType,
        fields: [
          {
            name: "Representative ID Front",
            fieldName: "representativeIdFront",
            type: "file" as const,
            description: "Front side of representative's ID",
            required: true,
          },
          {
            name: "Representative ID Back",
            fieldName: "representativeIdBack",
            type: "file" as const,
            description: "Back side of representative's ID",
            required: false,
          },
          {
            name: "Proof of Authority",
            fieldName: "representativeProofOfAuthority",
            type: "file" as const,
            description: "Document proving representative's authority",
            required: true,
          },
        ],
      };
    }
  }

  // Generic fallback - document upload
  return {
    actionType: "document" as ResubmissionActionType,
    fields: [
      {
        name: "Supporting Document",
        fieldName: "proofOfAddress",
        type: "file" as const,
        description: "Upload relevant supporting documents",
        required: true,
      },
    ],
  };
};

export function ComplianceTracker({
  steps,
  currentStep = 0,
  userType = "INDIVIDUAL",
  onResubmissionSuccess,
  existingKycData,
}: ComplianceTrackerProps) {
  const [resubmissionDialogOpen, setResubmissionDialogOpen] = useState(false);
  const [selectedStep, setSelectedStep] = useState<ComplianceStep | null>(
    null
  );
  const getStepIcon = (stepNumber: number, stepStatus: string) => {
    // Show failed icon for failed steps
    if (stepStatus === "failed") {
      return <AlertCircle className="h-5 w-5 text-red-500" />;
    }
    // Show completed icon for completed steps
    if (stepStatus === "completed") {
      return <CheckCircle className="h-5 w-5 text-secondary/80" />;
    }
    // Show in-progress icon for active step
    if (stepStatus === "in_progress") {
      return <Clock className="h-5 w-5 text-primary animate-pulse" />;
    }
    // Show pending icon for future steps
    if (stepNumber < currentStep) {
      return <CheckCircle className="h-5 w-5 text-secondary/80" />;
    }
    if (stepNumber === currentStep) {
      return <Clock className="h-5 w-5 text-primary animate-pulse" />;
    }
    return <AlertCircle className="h-5 w-5 text-muted-foreground" />;
  };

  const completedSteps = steps.filter(
    (step) => step.status === "completed",
  ).length;
  const progressPercentage = (completedSteps / steps.length) * 100;

  // Get step-specific error message
  const getStepErrorMessage = (step: ComplianceStep): string => {
    const stepTitle = step.title.toLowerCase();
    
    if (stepTitle.includes("document validation")) {
      return "Your uploaded documents could not be verified. Please ensure all ID documents are clear, valid, and not expired. Upload new, high-quality scans or photos of your documents.";
    }
    
    if (stepTitle.includes("face match")) {
      return "Face match verification failed. Your selfie does not match the photo on your ID document. Please ensure you're using a clear, recent selfie with good lighting and your face is clearly visible.";
    }
    
    if (stepTitle.includes("sanctions") || stepTitle.includes("pep")) {
      return "Sanctions & PEP screening failed. Your details matched against restricted lists. Please contact our compliance team at compliance@sghs.gh for further assistance.";
    }
    
    if (stepTitle.includes("proof of address") || stepTitle.includes("address validation")) {
      return "Address verification failed. Your proof of address document is invalid, expired, or doesn't match your provided address. Please upload a valid utility bill, bank statement, or tenancy agreement dated within the last 3 months.";
    }
    
    if (stepTitle.includes("risk scoring")) {
      return "Risk assessment did not meet requirements. Based on the information provided, your account requires additional verification. Please contact our compliance team at compliance@sghs.gh for next steps.";
    }
    
    if (stepTitle.includes("approval") || stepTitle.includes("audit")) {
      return "Final approval failed. Your application did not meet all compliance requirements. Please review all submitted information and contact our compliance team at compliance@sghs.gh for specific details on what needs to be corrected.";
    }
    
    // Generic fallback
    return "This verification step failed. Please check your submitted information and contact our compliance team at compliance@sghs.gh if you need assistance.";
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield className="h-4 w-4" />
          Verification Progress
        </CardTitle>
        <CardDescription className="text-xs">
          Your KYC application is being processed through our compliance
          verification steps
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-4">
        {/* Progress Overview */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium">Overall Progress</span>
            <span className="text-xs text-muted-foreground">
              {completedSteps}/{steps.length}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-1.5" />
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Started</span>
            <span>{Math.round(progressPercentage)}%</span>
            <span>Verified</span>
          </div>
        </div>

        {/* Steps List */}
        <div className="space-y-2">
          {steps.map((step) => (
            <div key={step.step} className={`flex items-start gap-2.5 p-2 rounded-lg hover:bg-muted/50 transition-colors ${step.status === "failed" ? "border border-red-200 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/10" : ""}`}>
              <div className="flex-shrink-0 mt-0.5">{getStepIcon(step.step, step.status)}</div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-medium text-xs leading-tight">{step.title}</h4>
                  <Badge
                    variant={
                      step.status === "completed"
                        ? "default"
                        : step.status === "in_progress"
                          ? "secondary"
                          : step.status === "failed"
                            ? "destructive"
                            : "outline"
                    }
                    className="text-[10px] py-0 px-1.5 shrink-0"
                  >
                    {step.status === "completed"
                      ? "Done"
                      : step.status === "in_progress"
                        ? "Active"
                        : step.status === "failed"
                          ? "Failed"
                          : "Pending"}
                  </Badge>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
                {step.status === "failed" && (
                  <div className="space-y-2">
                    <div className="text-[10px] text-red-600 bg-red-50 dark:bg-red-950/20 p-2 rounded border border-red-200 dark:border-red-900/50">
                      <div className="font-medium mb-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Verification Failed
                      </div>
                      <p className="leading-relaxed">
                        {getStepErrorMessage(step)}
                      </p>
                      {step.rejectionReason && (
                        <p className="mt-1 font-medium">
                          Reason: {step.rejectionReason}
                        </p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-[10px] h-7"
                      onClick={() => {
                        setSelectedStep(step);
                        setResubmissionDialogOpen(true);
                      }}
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Resubmit Documents
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Estimated Timeline */}
        <div className="bg-primary/10 dark:bg-primary/20 p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <Clock className="h-3.5 w-3.5 text-primary dark:text-primary/40" />
            <span className="text-xs font-medium text-primary dark:text-primary/80">
              Timeline
            </span>
          </div>
          <p className="text-[10px] text-primary/80 dark:text-primary/20 leading-relaxed">
            KYC verification typically takes 1-3 business days. You will receive
            email notifications at each step.
          </p>
        </div>

        {/* Support Information */}
        <div className="bg-muted p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium">
              Need Help?
            </span>
          </div>
          <div className="space-y-0.5 text-[10px] text-muted-foreground">
            <p>• Email: compliance@sghs.gh</p>
            <p>• Phone: +233 30 123 4567</p>
            <p>• Hours: Mon-Fri, 8AM-5PM GMT</p>
          </div>
        </div>
      </CardContent>

      {/* Resubmission Dialog */}
      {selectedStep && (() => {
        const config = getResubmissionConfig(selectedStep, userType, existingKycData);
        return (
          <ResubmissionDialog
            open={resubmissionDialogOpen}
            onOpenChange={setResubmissionDialogOpen}
            stepTitle={selectedStep.title}
            stepDescription={selectedStep.description}
            actionType={config.actionType}
            fields={config.fields}
            userType={userType}
            existingData={existingKycData}
            onSuccess={() => {
              onResubmissionSuccess?.();
              setResubmissionDialogOpen(false);
              setSelectedStep(null);
            }}
          />
        );
      })()}
    </Card>
  );
}

// Risk Assessment Component
interface RiskAssessmentProps {
  riskLevel: "low" | "medium" | "high";
  riskScore: number;
  riskFactors?: string[];
}

export function RiskAssessment({
  riskLevel,
  riskScore,
  riskFactors = [],
}: RiskAssessmentProps) {
  const getRiskColor = (level: string) => {
    switch (level) {
      case "low":
        return "text-green-600 bg-green-50";
      case "medium":
        return "text-yellow-600 bg-yellow-50";
      case "high":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case "low":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "medium":
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case "high":
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Risk Assessment
        </CardTitle>
        <CardDescription>
          Your account has been assessed for compliance risk factors
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getRiskIcon(riskLevel)}
            <span className="font-medium">Risk Level</span>
          </div>
          <Badge className={`${getRiskColor(riskLevel)} border-0`}>
            {riskLevel.toUpperCase()}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Risk Score</span>
            <span>{riskScore}/100</span>
          </div>
          <Progress value={riskScore} className="h-2" />
        </div>

        {riskFactors.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Risk Factors Identified:</h4>
            <ul className="space-y-1">
              {riskFactors.map((factor, index) => (
                <li
                  key={index}
                  className="text-sm text-muted-foreground flex items-center gap-2"
                >
                  <div className="w-1 h-1 bg-gray-400 rounded-full" />
                  {factor}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="text-xs text-muted-foreground">
          Risk assessment is based on various factors including document
          verification, sanctions screening, and transaction patterns.
        </div>
      </CardContent>
    </Card>
  );
}

// Document Status Component
interface DocumentStatusProps {
  documents: Array<{
    name: string;
    status: "pending" | "verified" | "rejected" | "expired";
    uploadedAt?: string;
    verifiedAt?: string;
    rejectionReason?: string;
    url?: string;
    fieldName?: string; // Field name for resubmission
  }>;
  userType?: "INDIVIDUAL" | "BUSINESS";
  onResubmissionSuccess?: () => void;
}

export function DocumentStatus({
  documents,
  userType = "INDIVIDUAL",
  onResubmissionSuccess,
}: DocumentStatusProps) {
  const [resubmissionDialogOpen, setResubmissionDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<typeof documents[0] | null>(null);

  // Map document name to field name
  const getFieldNameForDocument = (docName: string): string => {
    const name = docName.toLowerCase();
    
    // Individual documents
    if (name.includes("id") && name.includes("front")) return "idDocumentFront";
    if (name.includes("id") && name.includes("back")) return "idDocumentBack";
    if (name.includes("selfie")) return "selfieVerification";
    if (name.includes("address") || name.includes("proof")) return "proofOfAddress";
    
    // Business documents
    if (name.includes("certificate") && name.includes("incorporation")) return "certificateOfIncorporation";
    if (name.includes("tax")) return "taxCertificate";
    if (name.includes("articles")) return "articlesOfAssociation";
    if (name.includes("trading")) return "tradingLicense";
    if (name.includes("sector")) return "sectorLicense";
    if (name.includes("utility")) return "utilityBill";
    if (name.includes("bank")) return "bankStatement";
    if (name.includes("board")) return "boardResolution";
    if (name.includes("shareholder")) return "shareholderRegister";
    if (name.includes("representative") && name.includes("front")) return "representativeIdFront";
    if (name.includes("representative") && name.includes("back")) return "representativeIdBack";
    if (name.includes("representative") && name.includes("authority")) return "representativeProofOfAuthority";
    
    return "proofOfAddress"; // Default fallback
  };
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "verified":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "rejected":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "expired":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "verified":
        return "text-green-600 bg-green-50";
      case "rejected":
        return "text-red-600 bg-red-50";
      case "expired":
        return "text-yellow-600 bg-yellow-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Status
        </CardTitle>
        <CardDescription>
          Status of your uploaded documents and verification progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {documents.map((doc, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 border rounded-lg"
          >
            <div className="flex items-center gap-3">
              {getStatusIcon(doc.status)}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{doc.name}</p>
                  {doc.url && (
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-primary/80 transition-colors"
                      title="View document"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                {doc.uploadedAt && (
                  <p className="text-xs text-muted-foreground">
                    Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                  </p>
                )}
                {doc.verifiedAt && (
                  <p className="text-xs text-muted-foreground">
                    Verified: {new Date(doc.verifiedAt).toLocaleDateString()}
                  </p>
                )}
                {doc.rejectionReason && (
                  <p className="text-xs text-red-600">{doc.rejectionReason}</p>
                )}
              </div>
            </div>
          </div>
        ))}

        {documents.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>No documents uploaded yet</p>
          </div>
        )}
      </CardContent>

      {/* Resubmission Dialog for Documents */}
      {selectedDocument && (
        <ResubmissionDialog
          open={resubmissionDialogOpen}
          onOpenChange={setResubmissionDialogOpen}
          stepTitle={`Resubmit ${selectedDocument.name}`}
          stepDescription={
            selectedDocument.rejectionReason ||
            "Please upload a new version of this document."
          }
          actionType="document"
          fields={[
            {
              name: selectedDocument.name,
              fieldName: selectedDocument.fieldName || getFieldNameForDocument(selectedDocument.name),
              type: "file" as const,
              description: "Upload a new version of this document",
              required: true,
            },
          ]}
          userType={userType}
          onSuccess={() => {
            onResubmissionSuccess?.();
            setResubmissionDialogOpen(false);
            setSelectedDocument(null);
          }}
        />
      )}
    </Card>
  );
}
