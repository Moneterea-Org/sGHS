import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { FailedVerification } from "@/app/(main)/platform/frontend/kyc-aml/failed-verifications/_components/schema";
import { KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import api from "@/lib/axios";

export interface KycDetails {
  id: string;
  userId: string;
  type: "INDIVIDUAL" | "BUSINESS";
  overallStatus: "PENDING" | "IN_PROGRESS" | "VERIFIED" | "REJECTED";
  overallProgress: number;
  personalInfo?: {
    firstName: string;
    lastName: string;
    middleName?: string;
    dateOfBirth: string;
    nationality: string;
  };
  documentInfo?: {
    idType: string;
    idNumber: string;
    idExpiryDate?: string;
    documentFrontUrl: string;
    documentBackUrl?: string;
    selfieUrl?: string;
    proofOfAddressUrl?: string;
  };
  addressInfo?: {
    address: string;
    city: string;
    country: string;
  };
  businessInformation?: {
    legalEntityName: string;
    businessRegistrationNumber: string;
    businessType: string;
    taxIdentificationNumber?: string;
    registeredAddress: string;
    operationalAddress?: string;
    contactEmail: string;
    contactPhoneNumber: string;
    sourceOfFunds?: string;
  };
  representative?: {
    name: string;
    position: string;
    idType: string;
    idNumber: string;
  };
  personnel?: {
    directors?: Array<{
      fullName: string;
      position: string;
      idType: string;
      idNumber: string;
      nationality?: string;
    }>;
    shareholders?: Array<{
      fullName: string;
      shareholderType: string;
      ownershipPercentage: number;
    }>;
    authorizedSignatories?: Array<{
      fullName: string;
      position: string;
      idType: string;
      idNumber: string;
    }>;
    beneficialOwners?: Array<any>;
  };
  verificationSteps?: any;
  verificationStatus?: {
    overall?: {
      status: string;
      progress: number;
      rejectionReason?: string | null;
    };
    steps?: any;
  };
  documents?: any;
  timestamps?: {
    submittedAt: string;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
  };
  rejection?: {
    reason: string;
  } | null;
  user?: {
    id: string;
    email: string;
    kycStatus: string;
    kycVerifiedAt?: string;
    kycExpiresAt?: string;
  };
  businessProfile?: {
    id: string;
    businessName: string;
    registrationNumber: string;
    tinNumber?: string;
    businessType: string;
    kycStatus: string;
    kycVerifiedAt?: string;
  };
}

export interface ApproveRejectKycDto {
  approved: boolean;
  tier?: string; // KYC tier to assign (TIER_1, TIER_2, etc.)
  reason?: string;
  reviewNotes?: string;
}

export const kycService = {
  // Get KYC/AML Overview data
  // Uses new endpoint: GET /staff/kyc/stats
  getKycAmlOverview: async (): Promise<KycAmlOverview> => {
    try {
      const { data } = await api.get<{
        standard: any;
        business: any;
        combined: {
          total: number;
          pending: number;
          approved: number;
          rejected: number;
        };
      }>("/staff/kyc/stats");
      
      // Transform to match expected format
      const totalApplications = data.combined.total;
      const pending = data.combined.pending;
      const verified = data.combined.approved;
      const rejected = data.combined.rejected;

      return {
        summary: {
          totalApplications,
          individualKyc: data.standard?.total || 0,
          businessKyc: data.business?.total || 0,
          pending,
          inProgress: 0,
          verified,
          rejected,
          averageProcessingTime: "0 days",
          complianceRate: totalApplications > 0 ? ((verified / totalApplications) * 100) : 0,
        },
        statusBreakdown: {
          pending: {
            count: pending,
            percentage: totalApplications > 0 ? ((pending / totalApplications) * 100) : 0,
            individual: data.standard?.pending || 0,
            business: data.business?.pending || 0,
          },
          inProgress: {
            count: 0,
            percentage: 0,
            individual: 0,
            business: 0,
          },
          verified: {
            count: verified,
            percentage: totalApplications > 0 ? ((verified / totalApplications) * 100) : 0,
            individual: data.standard?.approved || 0,
            business: data.business?.approved || 0,
          },
          rejected: {
            count: rejected,
            percentage: totalApplications > 0 ? ((rejected / totalApplications) * 100) : 0,
            individual: data.standard?.rejected || 0,
            business: data.business?.rejected || 0,
          },
        },
        riskRatingDistribution: {
          low: { count: 0, percentage: 0, label: "LOW" },
          medium: { count: 0, percentage: 0, label: "MEDIUM" },
          high: { count: 0, percentage: 0, label: "HIGH" },
          prohibited: { count: 0, percentage: 0, label: "PROHIBITED" },
        },
        processingTimeMetrics: {
          individual: { average: "0 days", median: "0 days", fastest: "0 days", slowest: "0 days" },
          business: { average: "0 days", median: "0 days", fastest: "0 days", slowest: "0 days" },
        },
        recentSubmissions: [],
      } as KycAmlOverview;
    } catch (error) {
      console.error("Error fetching KYC/AML Overview data:", error);
      throw error;
    }
  },
  // Get all pending verifications
  // Uses new endpoints: GET /staff/kyc/individual/pending and GET /staff/kyc/business/pending
  getPendingVerifications: async (): Promise<PendingVerification[]> => {
    try {
      // Fetch both standard and business pending verifications
      const [standardResponse, businessResponse] = await Promise.all([
        api.get("/staff/kyc/standard/pending", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
        api.get("/staff/kyc/business/pending", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
      ]);

      const standardData = standardResponse.data?.data || [];
      const businessData = businessResponse.data?.data || [];

      // Combine and format results
      const standard = standardData.map((item: any) => ({
        ...item,
        type: "INDIVIDUAL" as const, // Keep INDIVIDUAL for frontend schema compatibility
      }));

      const business = businessData.map((item: any) => ({
        ...item,
        type: "BUSINESS" as const,
      }));

      return [...standard, ...business];
    } catch (error) {
      console.error("Error fetching pending verifications:", error);
      return [];
    }
  },

  // Get approved verifications
  // Uses new endpoints: GET /staff/kyc/individual/approved and GET /staff/kyc/business/approved
  getApprovedVerifications: async (): Promise<ApprovedVerification[]> => {
    try {
      // Fetch both standard and business approved verifications
      const [standardResponse, businessResponse] = await Promise.all([
        api.get("/staff/kyc/standard/approved", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
        api.get("/staff/kyc/business/approved", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
      ]);

      const standardData = standardResponse.data?.data || [];
      const businessData = businessResponse.data?.data || [];

      // Combine and format results
      const standard = standardData.map((item: any) => ({
        ...item,
        type: "INDIVIDUAL" as const, // Keep INDIVIDUAL for frontend schema compatibility
      }));

      const business = businessData.map((item: any) => ({
        ...item,
        type: "BUSINESS" as const,
      }));

      return [...standard, ...business];
    } catch (error) {
      console.error("Error fetching approved verifications:", error);
      return [];
    }
  },

  // Get failed/rejected verifications
  // Uses new endpoints: GET /staff/kyc/individual/rejected and GET /staff/kyc/business/rejected
  getFailedVerifications: async (): Promise<FailedVerification[]> => {
    try {
      // Fetch both standard and business rejected verifications
      const [standardResponse, businessResponse] = await Promise.all([
        api.get("/staff/kyc/standard/rejected", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
        api.get("/staff/kyc/business/rejected", {
          params: {
            page: 1,
            limit: 100,
          },
        }).catch(() => ({ data: { data: [] } })),
      ]);

      const standardData = standardResponse.data?.data || [];
      const businessData = businessResponse.data?.data || [];

      // Combine and format results
      const standard = standardData.map((item: any) => ({
        ...item,
        type: "INDIVIDUAL" as const, // Keep INDIVIDUAL for frontend schema compatibility
      }));

      const business = businessData.map((item: any) => ({
        ...item,
        type: "BUSINESS" as const,
      }));

      return [...standard, ...business];
    } catch (error) {
      console.error("Error fetching failed verifications:", error);
      return [];
    }
  },

  // Get KYC details by KYC record ID
  // Uses new endpoints: GET /staff/kyc/standard/:id or GET /staff/kyc/business/:id
  // Tries standard first, then business if not found
  getKycDetailsById: async (
    kycRecordId: string,
    type?: "INDIVIDUAL" | "BUSINESS",
  ): Promise<KycDetails> => {
    try {
      // If type is provided, use it directly
      if (type === "BUSINESS") {
        const { data } = await api.get(`/staff/kyc/business/${kycRecordId}`);
        return { ...data, type: "BUSINESS" };
      }

      // Try standard first (most common)
      try {
        const { data } = await api.get(`/staff/kyc/standard/${kycRecordId}`);
        return { ...data, type: "INDIVIDUAL" }; // Keep INDIVIDUAL for frontend schema compatibility
      } catch (standardError: any) {
        // If standard fails with 404, try business
        if (standardError?.response?.status === 404 || type === "INDIVIDUAL") {
          throw standardError; // Re-throw if explicitly individual or not 404
        }
        const { data } = await api.get(`/staff/kyc/business/${kycRecordId}`);
        return { ...data, type: "BUSINESS" };
      }
    } catch (error) {
      console.error("Error fetching KYC details by ID:", error);
      throw error;
    }
  },

  // Approve or reject KYC
  // Uses new endpoints: POST /staff/kyc/standard/:id/approve or /reject
  //                     POST /staff/kyc/business/:id/approve or /reject
  approveRejectKyc: async (
    verificationId: string,
    decision: ApproveRejectKycDto,
    type?: "INDIVIDUAL" | "BUSINESS",
  ): Promise<{ message: string }> => {
    try {
      const endpoint = type === "BUSINESS" ? "business" : "standard";
      const action = decision.approved ? "approve" : "reject";
      const body = decision.approved
        ? { 
            tier: decision.tier || (type === "BUSINESS" ? "TIER_2" : "TIER_1"), 
            notes: decision.reviewNotes || undefined 
          }
        : { reason: decision.reason || "Rejected", notes: decision.reviewNotes };

      const { data } = await api.post(
        `/staff/kyc/${endpoint}/${verificationId}/${action}`,
        body,
      );
      return data;
    } catch (error) {
      console.error("Error approving/rejecting KYC:", error);
      throw error;
    }
  },

  // Review standard step
  // Uses new endpoints: PATCH /staff/kyc/standard/:id/step or PATCH /staff/kyc/business/:id/step
  reviewStep: async (
    verificationId: string,
    step: string,
    status: "COMPLETED" | "FAILED" | "IN_PROGRESS",
    reason?: string,
    notes?: string,
    type?: "INDIVIDUAL" | "BUSINESS",
  ): Promise<{ message: string }> => {
    try {
      const endpoint = type === "BUSINESS" ? "business" : "standard";
      const { data } = await api.patch(
        `/staff/kyc/${endpoint}/${verificationId}/step`,
        {
          step,
          status,
          notes,
        },
      );
      return data;
    } catch (error) {
      console.error("Error reviewing step:", error);
      throw error;
    }
  },
};
