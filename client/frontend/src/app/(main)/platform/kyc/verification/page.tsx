import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAuthUser, serverApi } from "@/middleware/auth-middleware";

import { KYCVerificationClient } from "./_components/kyc-verification-client";

export default async function KYCVerificationPage() {
  const user = await getAuthUser();

  if (!user) {
    redirect("/auth/login");
  }

  const kycStatus = user.kycStatus?.toUpperCase();

  console.log("KYC Status:", kycStatus);

  // Redirect VERIFIED/APPROVED users to dashboard (they don't need to access verification page)
  if (kycStatus === "VERIFIED" || kycStatus === "APPROVED") {
    redirect("/platform/dashboard");
  }

  // Redirect to form page if KYC not started (null, undefined, or empty)
  if (!kycStatus || kycStatus === "PENDING") {
    redirect("/platform/kyc");
  }

  // Fetch compliance steps, documents, and KYC data from API
  let complianceSteps = [];
  let documents = [];
  let kycData = null;
  let submittedAtTimestamp: number | undefined = undefined;

  // Helper function to map API status to component status
  const mapStatus = (
    status: string,
  ): "pending" | "in_progress" | "completed" | "failed" => {
    const upperStatus = status.toUpperCase();
    if (upperStatus === "PENDING") return "pending";
    if (upperStatus === "IN_PROGRESS" || upperStatus === "INPROGRESS")
      return "in_progress";
    if (upperStatus === "COMPLETED" || upperStatus === "VERIFIED")
      return "completed";
    if (upperStatus === "FAILED" || upperStatus === "REJECTED") return "failed";
    return "pending";
  };

  // Helper function to transform individual/STANDARD verification steps
  const transformIndividualVerificationSteps = (
    verificationSteps: any,
    overallRejectionReason?: string | null,
  ): any[] => {
    if (!verificationSteps || typeof verificationSteps !== "object") {
      return [];
    }

    // Map individual verification steps to numbered steps with descriptions
    const stepMapping: Array<{
      key: string;
      step: number;
      title: string;
      description: string;
    }> = [
      {
        key: "documentValidation",
        step: 1,
        title: "Document Validation",
        description:
          verificationSteps.documentValidation?.description ||
          "All uploaded IDs and documents must be verified for authenticity using a KYC/ID verification API or manual compliance review.",
      },
      {
        key: "faceMatch",
        step: 2,
        title: "Face Match Verification",
        description:
          verificationSteps.faceMatch?.description ||
          "AI-powered face-matching or liveness detection for selfie validation.",
      },
      {
        key: "sanctionsScreening",
        step: 3,
        title: "Sanctions & PEP Screening",
        description:
          verificationSteps.sanctionsScreening?.description ||
          "Users screened against global sanctions and politically exposed person lists.",
      },
      {
        key: "addressValidation",
        step: 4,
        title: "Proof of Address Validation",
        description:
          verificationSteps.addressValidation?.description ||
          "Automated or manual verification of address documents.",
      },
      {
        key: "riskScoring",
        step: 5,
        title: "Risk Scoring",
        description:
          verificationSteps.riskScoring?.description ||
          "Assign low, medium, or high risk score for each user based on KYC data and screening.",
      },
      {
        key: "approvalAudit",
        step: 6,
        title: "Approval & Audit Trail",
        description:
          verificationSteps.approvalAudit?.description ||
          "Compliance team approves verified accounts and maintains audit logs for regulators.",
      },
    ];

    return stepMapping
      .filter((mapping) => verificationSteps[mapping.key])
      .map((mapping) => {
        const stepData = verificationSteps[mapping.key];
        return {
          step: mapping.step,
          title: mapping.title,
          description: stepData.description || mapping.description,
          status: mapStatus(stepData.status || "PENDING"),
          rejectionReason:
            stepData.rejectionReason ||
            (stepData.status === "FAILED" ? overallRejectionReason : null) ||
            null,
        };
      });
  };

  // Helper function to transform business verification steps
  const transformBusinessVerificationSteps = (
    verificationSteps: any,
    overallRejectionReason?: string | null,
  ): any[] => {
    if (!verificationSteps || typeof verificationSteps !== "object") {
      return [];
    }

    // Map business verification steps to numbered steps with descriptions
    const stepMapping: Array<{
      key: string;
      step: number;
      title: string;
      description: string;
    }> = [
      {
        key: "businessRegistration",
        step: 1,
        title: "Business Registration Verification",
        description:
          "Verify business registration with Ghana Registrar General",
      },
      {
        key: "companyDocuments",
        step: 2,
        title: "Company Documents Verification",
        description:
          "Verify Certificate of Incorporation, Tax Certificate, and other documents",
      },
      {
        key: "directorsKyc",
        step: 3,
        title: "Directors KYC",
        description: "All directors must complete individual KYC",
      },
      {
        key: "uboVerification",
        step: 4,
        title: "UBO Verification",
        description: "All beneficial owners (>25% ownership) must complete KYC",
      },
      {
        key: "businessAddress",
        step: 5,
        title: "Business Address Verification",
        description: "Verify business operating address",
      },
      {
        key: "sanctionsScreening",
        step: 6,
        title: "Sanctions & PEP Screening",
        description:
          "Screen company, directors, and UBOs against sanctions lists",
      },
      {
        key: "businessActivity",
        step: 7,
        title: "Business Activity Verification",
        description: "Verify business activities and operations",
      },
      {
        key: "riskAssessment",
        step: 8,
        title: "Risk Assessment",
        description: "Assess overall business risk profile",
      },
    ];

    return stepMapping
      .filter((mapping) => verificationSteps[mapping.key])
      .map((mapping) => {
        const stepData = verificationSteps[mapping.key];
        return {
          step: mapping.step,
          title: mapping.title,
          description: mapping.description,
          status: mapStatus(stepData.status || "PENDING"),
          rejectionReason:
            stepData.rejectionReason ||
            (stepData.status === "FAILED" ? overallRejectionReason : null) ||
            null,
        };
      });
  };

  // Helper function to transform documents object to array
  const transformDocuments = (documentsObj: any): any[] => {
    if (!documentsObj || typeof documentsObj !== "object") {
      return [];
    }

    const documentList: any[] = [];

    // Registration documents
    if (documentsObj.registration) {
      if (documentsObj.registration.certificateOfIncorporation) {
        documentList.push({
          name: "Certificate of Incorporation",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.registration.certificateOfIncorporation,
        });
      }
      if (documentsObj.registration.taxCertificate) {
        documentList.push({
          name: "Tax Certificate",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.registration.taxCertificate,
        });
      }
      if (documentsObj.registration.articlesOfAssociation) {
        documentList.push({
          name: "Articles of Association",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.registration.articlesOfAssociation,
        });
      }
      if (documentsObj.registration.tradingLicense) {
        documentList.push({
          name: "Trading License",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.registration.tradingLicense,
        });
      }
      if (documentsObj.registration.sectorLicense) {
        documentList.push({
          name: "Sector License",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.registration.sectorLicense,
        });
      }
    }

    // Address proof documents
    if (documentsObj.addressProof) {
      if (documentsObj.addressProof.proofOfBusinessAddress) {
        documentList.push({
          name: "Proof of Business Address",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.addressProof.proofOfBusinessAddress,
        });
      }
      if (documentsObj.addressProof.utilityBill) {
        documentList.push({
          name: "Utility Bill",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.addressProof.utilityBill,
        });
      }
    }

    // Financial documents
    if (documentsObj.financial?.bankStatement) {
      documentList.push({
        name: "Bank Statement",
        status: "pending" as const,
        uploadedAt: new Date().toISOString(),
        verifiedAt: undefined,
        rejectionReason: undefined,
        url: documentsObj.financial.bankStatement,
      });
    }

    // Corporate documents
    if (documentsObj.corporate) {
      if (documentsObj.corporate.boardResolution) {
        documentList.push({
          name: "Board Resolution",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.corporate.boardResolution,
        });
      }
      if (documentsObj.corporate.shareholderRegister) {
        documentList.push({
          name: "Shareholder Register",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.corporate.shareholderRegister,
        });
      }
    }

    // Representative ID documents
    if (documentsObj.representativeId) {
      if (documentsObj.representativeId.front) {
        documentList.push({
          name: "Representative ID Front",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.representativeId.front,
        });
      }
      if (documentsObj.representativeId.back) {
        documentList.push({
          name: "Representative ID Back",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.representativeId.back,
        });
      }
      if (documentsObj.representativeId.proofOfAuthority) {
        documentList.push({
          name: "Proof of Authority",
          status: "pending" as const,
          uploadedAt: new Date().toISOString(),
          verifiedAt: undefined,
          rejectionReason: undefined,
          url: documentsObj.representativeId.proofOfAuthority,
        });
      }
    }

    return documentList;
  };

  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("_sghs_userId")?.value;

    if (sessionId) {
      const [kycResponse, complianceResponse, documentsResponse] =
        await Promise.all([
          serverApi
            .get("/kyc/details", {
              headers: {
                Cookie: `_sghs_userId=${sessionId}`,
              },
            })
            .catch(() => null),
          serverApi
            .get("/kyc/compliance", {
              headers: {
                Cookie: `_sghs_userId=${sessionId}`,
              },
            })
            .catch(() => null),
          serverApi
            .get("/kyc/documents", {
              headers: {
                Cookie: `_sghs_userId=${sessionId}`,
              },
            })
            .catch(() => null),
        ]);

      if (kycResponse?.data) {
        kycData = kycResponse.data;

        // Extract submittedAt timestamp
        if (kycData.timestamps?.submittedAt) {
          submittedAtTimestamp = new Date(
            kycData.timestamps.submittedAt,
          ).getTime();
        } else if (kycData.submittedAt) {
          submittedAtTimestamp =
            typeof kycData.submittedAt === "string"
              ? new Date(kycData.submittedAt).getTime()
              : kycData.submittedAt;
        }

        // Transform verification steps based on user type
        if (user.type === "BUSINESS") {
          // Transform business verification steps if present (new structure: verificationStatus.steps)
          if (kycData.verificationStatus?.steps) {
            const overallRejectionReason =
              kycData.verificationStatus?.overall?.rejectionReason;
            complianceSteps = transformBusinessVerificationSteps(
              kycData.verificationStatus.steps,
              overallRejectionReason,
            );
          }
          // Fallback to old structure (verificationSteps)
          else if (kycData.verificationSteps) {
            complianceSteps = transformBusinessVerificationSteps(
              kycData.verificationSteps,
            );
          }
        } else if (user.type === "STANDARD" || user.type === "INDIVIDUAL") {
          // Transform individual/STANDARD verification steps
          if (kycData.verificationSteps) {
            const overallRejectionReason =
              kycData.rejection?.reason || kycData.status?.rejectionReason;
            complianceSteps = transformIndividualVerificationSteps(
              kycData.verificationSteps,
              overallRejectionReason,
            );
          }
        }

        // Transform documents object to array (new structure: documents object)
        if (kycData.documents && user.type === "BUSINESS") {
          documents = transformDocuments(kycData.documents);
        }
      }

      // If compliance endpoint returns data, use it (may override business steps)
      if (complianceResponse?.data) {
        const complianceData = Array.isArray(complianceResponse.data)
          ? complianceResponse.data
          : complianceResponse.data?.data || [];

        // Only use if we don't have business verification steps
        if (complianceData.length > 0 && complianceSteps.length === 0) {
          complianceSteps = complianceData.map((step: any) => ({
            step: step.step || 0,
            title: step.title || "",
            description: step.description || "",
            status: mapStatus(step.status || "PENDING"),
            rejectionReason: step.rejectionReason || null,
          }));
        }
      }

      // If documents endpoint returns data, use it (may override documents from kycResponse)
      if (documentsResponse?.data) {
        const documentsData = Array.isArray(documentsResponse.data)
          ? documentsResponse.data
          : documentsResponse.data?.data || [];

        // Only use if we don't have documents from kycResponse
        if (documentsData.length > 0 && documents.length === 0) {
          documents = documentsData.map((doc: any) => ({
            name: doc.documentName || doc.name || "",
            status: (doc.status || "pending") as
              | "pending"
              | "verified"
              | "rejected",
            uploadedAt: doc.uploadedAt
              ? new Date(doc.uploadedAt).toISOString()
              : new Date().toISOString(),
            verifiedAt: doc.verifiedAt
              ? new Date(doc.verifiedAt).toISOString()
              : undefined,
            rejectionReason: doc.rejectionReason || undefined,
            url: doc.url || doc.documentUrl || undefined,
          }));
        }
      }
    }
  } catch (error) {
    console.error("[KYC Verification] Failed to fetch compliance data:", error);
    // Continue with empty arrays - component will handle gracefully
  }

  console.log("complianceSteps", complianceSteps);
  console.log("documents", documents);
  console.log("kycData", kycData);

  // Normalize kycStatus to component format (lowercase with underscores)
  const normalizedKycStatus = kycStatus?.toLowerCase().replace(/-/g, "_") as
    | "in_progress"
    | "under_review"
    | "approved"
    | "rejected"
    | undefined;

  return (
    <KYCVerificationClient
      user={user}
      kycStatus={normalizedKycStatus || "in_progress"}
      complianceSteps={complianceSteps}
      documents={documents}
      submittedAt={submittedAtTimestamp}
      kycData={kycData}
    />
  );
}
