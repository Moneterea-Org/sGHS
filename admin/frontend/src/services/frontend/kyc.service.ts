import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { FailedVerification } from "@/app/(main)/platform/frontend/kyc-aml/failed-verifications/_components/schema";
import { KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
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
  reason?: string;
  reviewNotes?: string;
}

export const kycService = {

  // Get KYC/AML Overview data
  getKycAmlOverview: async (): Promise<KycAmlOverview> => {
    try {
      const { data } = await api.get<KycAmlOverview>("/kyc/staff/overview");
      return data;
    } catch (error) {
      console.error("Error fetching KYC/AML Overview data:", error);
      throw error;
    }
  },
  // Get all pending verifications
  // This calls the admin backend API endpoint /kyc/staff/pending
  getPendingVerifications: async (): Promise<PendingVerification[]> => {
    try {
      const { data } = await api.get("/kyc/staff/pending", {
        params: {
          page: 1,
          limit: 100, // Get all pending verifications
        },
      });
      
      // The API returns { data: [...], pagination: {...}, filters: {...} }
      let result: PendingVerification[] = [];
      
      if (Array.isArray(data)) {
        result = data;
      } else if (data && typeof data === 'object') {
        // Check if data is wrapped in a property
        if (Array.isArray(data.data)) {
          result = data.data;
        } else if (Array.isArray(data.items)) {
          result = data.items;
        } else if (Array.isArray(data.results)) {
          result = data.results;
        }
      }
      
      // Map "STANDARD" type to "INDIVIDUAL" to match the schema
      result = result.map((item: any) => {
        if (item.type === "STANDARD") {
          return { ...item, type: "INDIVIDUAL" };
        }
        return item;
      });
      
      // Ensure we always return an array
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error("Error fetching pending verifications:", error);
      // Return empty array on error instead of throwing
      return [];
    }
  },

  // This calls the admin backend API endpoint /kyc/staff/approved
  getApprovedVerifications: async (): Promise<ApprovedVerification[]> => {
    try {
      const { data } = await api.get("/kyc/staff/approved", {
        params: {
          page: 1,
          limit: 100, // Get all approved verifications
        },
      });
      
      // The API returns { data: [...], pagination: {...}, filters: {...} }
      let result: ApprovedVerification[] = [];
      
      if (Array.isArray(data)) {
        result = data;
      } else if (data && typeof data === 'object') {
        // Check if data is wrapped in a property
        if (Array.isArray(data.data)) {
          result = data.data;
        } else if (Array.isArray(data.items)) {
          result = data.items;
        } else if (Array.isArray(data.results)) {
          result = data.results;
        }
      }
      
      // Map "STANDARD" type to "INDIVIDUAL" to match the schema
      result = result.map((item: any) => {
        if (item.type === "STANDARD") {
          return { ...item, type: "INDIVIDUAL" };
        }
        return item;
      });
      
      // Ensure we always return an array
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error("Error fetching pending verifications:", error);
      // Return empty array on error instead of throwing
      return [];
    }
  },

  // This calls the admin backend API endpoint /kyc/staff/failed
  getFailedVerifications: async (): Promise<FailedVerification[]> => {
    try {
      const { data } = await api.get("/kyc/staff/failed", {
        params: {
          page: 1,
          limit: 100, // Get all failed verifications
        },
      });
      
      // The API returns { data: [...], pagination: {...}, filters: {...} }
      let result: FailedVerification[] = [];
      
      if (Array.isArray(data)) {
        result = data;
      } else if (data && typeof data === 'object') {
        // Check if data is wrapped in a property
        if (Array.isArray(data.data)) {
          result = data.data;
        } else if (Array.isArray(data.items)) {
          result = data.items;
        } else if (Array.isArray(data.results)) {
          result = data.results;
        }
      }
      
      // Map "STANDARD" type to "INDIVIDUAL" to match the schema
      result = result.map((item: any) => {
        if (item.type === "STANDARD") {
          return { ...item, type: "INDIVIDUAL" };
        }
        return item;
      });
      
      // Ensure we always return an array
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error("Error fetching pending verifications:", error);
      // Return empty array on error instead of throwing
      return [];
    }
  },

  // Get KYC details by KYC record ID
  // This calls GET /kyc/staff/:id
  getKycDetailsById: async (kycRecordId: string): Promise<KycDetails> => {
    try {
      const { data } = await api.get(`/kyc/staff/${kycRecordId}`);
      return data;
    } catch (error) {
      console.error("Error fetching KYC details by ID:", error);
      throw error;
    }
  },

  // Approve or reject KYC
  // Note: The backend endpoint expects step and status, so we use the final step (approvalAudit)
  approveRejectKyc: async (
    verificationId: string,
    decision: ApproveRejectKycDto
  ): Promise<{ message: string }> => {
    try {
      const { data } = await api.post(
        `/kyc/staff/manual-review/${verificationId}`,
        {
          step: "approvalAudit", // Final step for overall approval
          status: decision.approved ? "COMPLETED" : "FAILED",
          reason: decision.reason,
          notes: decision.reviewNotes,
        }
      );
      return data;
    } catch (error) {
      console.error("Error approving/rejecting KYC:", error);
      throw error;
    }
  },

  // Review individual step
  reviewStep: async (
    verificationId: string,
    step: string,
    status: "COMPLETED" | "FAILED" | "IN_PROGRESS",
    reason?: string,
    notes?: string
  ): Promise<{ message: string }> => {
    try {
      const { data } = await api.post(
        `/kyc/staff/review-step/${verificationId}`,
        {
          step,
          status,
          reason,
          notes,
        }
      );
      return data;
    } catch (error) {
      console.error("Error reviewing step:", error);
      throw error;
    }
  },
};
