"use client";

import {
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Shield,
  UserCheck,
  ExternalLink,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import { type ComplianceStep } from "./schema";

interface ComplianceTrackerProps {
  steps: ComplianceStep[];
  currentStep?: number;
}

export function ComplianceTracker({
  steps,
  currentStep = 0,
}: ComplianceTrackerProps) {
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
                  <div className="text-[10px] text-red-600 bg-red-50 dark:bg-red-950/20 p-2 rounded border border-red-200 dark:border-red-900/50">
                    <div className="font-medium mb-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Verification Failed
                    </div>
                    <p className="leading-relaxed">
                      {getStepErrorMessage(step)}
                    </p>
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
  }>;
}

export function DocumentStatus({ documents }: DocumentStatusProps) {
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
            <Badge className={`${getStatusColor(doc.status)} border-0`}>
              {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
            </Badge>
          </div>
        ))}

        {documents.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>No documents uploaded yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
