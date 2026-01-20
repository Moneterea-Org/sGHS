import { apiClient } from "./client";

export type KycRecordType = "INDIVIDUAL" | "BUSINESS";
export type KycStatus = "PENDING" | "IN_PROGRESS" | "VERIFIED" | "REJECTED";

export interface KycVerificationStep {
  status?: string | null;
  completedAt?: string | null;
  riskScore?: number | null;
}

export interface PendingKycRecord {
  id: string;
  userId: string;
  type: KycRecordType;
  name: string;
  email: string;
  phone?: string | null;
  status: KycStatus;
  progress: number;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
  rejectionReason?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  idType?: string | null;
  idNumber?: string | null;
  riskRating?: string | null;
  riskScore?: string | null;
  businessName?: string | null;
  businessRegistrationNumber?: string | null;
  businessType?: string | null;
}

export type ApprovedKycRecord = PendingKycRecord;
export type FailedKycRecord = PendingKycRecord;

export interface KycStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface RiskRatingDistribution {
  low: number;
  medium: number;
  high: number;
  prohibited: number;
}

export interface ProcessingTimeMetrics {
  overallAverage: number;
  individual: {
    average: number;
    median: number;
    fastest: number;
    slowest: number;
  };
  business: {
    average: number;
    median: number;
    fastest: number;
    slowest: number;
  };
}

export interface KycStatsResponse {
  standard: KycStats;
  business: KycStats;
  combined: KycStats;
  riskRatings?: RiskRatingDistribution;
  processingTimes?: ProcessingTimeMetrics;
}

export interface PendingKycListResponse {
  data: PendingKycRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StandardKycDetails {
  id: string;
  userId: string;
  overallStatus: KycStatus;
  overallProgress: number;
  personalInfo?: {
    firstName?: string | null;
    lastName?: string | null;
    middleName?: string | null;
    dateOfBirth?: string | null;
    nationality?: string | null;
  };
  addressInfo?: {
    address?: string | null;
    city?: string | null;
    country?: string | null;
  };
  identityDocument?: {
    idType?: string | null;
    idNumber?: string | null;
    idExpiryDate?: string | null;
    documentFrontUrl?: string | null;
    documentBackUrl?: string | null;
  };
  supportingDocuments?: {
    selfieUrl?: string | null;
    proofOfAddressUrl?: string | null;
  };
  verificationSteps?: Record<string, KycVerificationStep>;
  documents?: Record<string, string | null>;
  reviewInfo?: {
    submittedAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
    rejectionReason?: string | null;
  };
}

export interface BusinessKycDetails {
  id: string;
  businessProfileId: string;
  user?: {
    id?: string | null;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    createdAt?: string | null;
    kycStatus?: string | null;
    kycTier?: string | null;
    kycVerifiedAt?: string | null;
  } | null;
  overallStatus: KycStatus;
  overallProgress: number;
  legalEntityName?: string | null;
  businessType?: string | null;
  businessRegistrationNumber?: string | null;
  taxIdentificationNumber?: string | null;
  registeredAddress?: string | null;
  operationalAddress?: string | null;
  contactEmail?: string | null;
  contactPhoneNumber?: string | null;
  sourceOfFunds?: string | null;
  representative?: {
    name?: string | null;
    position?: string | null;
    idType?: string | null;
    idNumber?: string | null;
  };
  documents?: Record<string, string | null>;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
  rejectionReason?: string | null;
  verificationSteps?: Record<string, KycVerificationStep>;
  reviewInfo?: {
    submittedAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
    rejectionReason?: string | null;
  };
}

export type KycDetails = (StandardKycDetails | BusinessKycDetails) & {
  type: KycRecordType;
};

export interface ApproveKycRequest {
  tier: string;
  notes?: string;
}

export interface RejectKycRequest {
  reason: string;
  notes?: string;
}

export interface ReviewKycStepRequest {
  step: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "FAILED";
  notes?: string;
}

const sortBySubmittedAt = (records: PendingKycRecord[]) => {
  return [...records].sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());
};

const sortByReviewedAt = (records: PendingKycRecord[]) => {
  return [...records].sort((a, b) => {
    const aValue = a.reviewedAt ? new Date(a.reviewedAt).getTime() : 0;
    const bValue = b.reviewedAt ? new Date(b.reviewedAt).getTime() : 0;
    return bValue - aValue;
  });
};

export const kycApi = {
  async getKycStats(): Promise<KycStatsResponse> {
    const response = await apiClient.get<KycStatsResponse>("/staff/kyc/stats");
    return response.data;
  },
  async getPendingKyc(params?: { page?: number; limit?: number }) {
    const [standardResponse, businessResponse] = await Promise.all([
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/standard/pending", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/business/pending", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
    ]);

    const standard = (standardResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "INDIVIDUAL",
    }));
    const business = (businessResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "BUSINESS",
    }));

    return sortBySubmittedAt([...standard, ...business]);
  },
  async getApprovedKyc(params?: { page?: number; limit?: number }) {
    const [standardResponse, businessResponse] = await Promise.all([
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/standard/approved", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/business/approved", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
    ]);

    const standard = (standardResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "INDIVIDUAL",
    }));
    const business = (businessResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "BUSINESS",
    }));

    return sortByReviewedAt([...standard, ...business]);
  },
  async getFailedKyc(params?: { page?: number; limit?: number }) {
    const [standardResponse, businessResponse] = await Promise.all([
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/standard/rejected", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
      apiClient
        .get<PendingKycListResponse>("/staff/kyc/business/rejected", {
          params: { page: params?.page ?? 1, limit: params?.limit ?? 100 },
        })
        .catch(() => ({
          data: {
            data: [],
            pagination: {
              page: params?.page ?? 1,
              limit: params?.limit ?? 100,
              total: 0,
              totalPages: 0,
            },
          } as PendingKycListResponse,
        })),
    ]);

    const standard = (standardResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "INDIVIDUAL",
    }));
    const business = (businessResponse.data?.data ?? []).map((record) => ({
      ...record,
      type: record.type ?? "BUSINESS",
    }));

    return sortByReviewedAt([...standard, ...business]);
  },
  async getKycDetailsById(kycId: string, type?: KycRecordType): Promise<KycDetails> {
    const fetchDetails = async <T>(url: string) => {
      const response = await apiClient.get<T>(url, {
        validateStatus: () => true,
      });
      return response;
    };

    if (type === "BUSINESS") {
      const businessResponse = await fetchDetails<BusinessKycDetails>(`/staff/kyc/business/${kycId}`);
      if (businessResponse.status === 200) {
        return { ...businessResponse.data, type: "BUSINESS" };
      }
      throw {
        statusCode: businessResponse.status || 404,
        message: "Business KYC record not found",
      };
    }
    if (type === "INDIVIDUAL") {
      const standardResponse = await fetchDetails<StandardKycDetails>(`/staff/kyc/standard/${kycId}`);
      if (standardResponse.status === 200) {
        return { ...standardResponse.data, type: "INDIVIDUAL" };
      }
      throw {
        statusCode: standardResponse.status || 404,
        message: "KYC record not found",
      };
    }

    const response = await fetchDetails<KycDetails>(`/staff/kyc/record/${kycId}`);
    if (response.status === 200) {
      return response.data;
    }

    throw {
      statusCode: response.status || 404,
      message: "KYC record not found",
    };
  },
  async approveKyc(kycId: string, payload: ApproveKycRequest, type: KycRecordType) {
    const endpoint = type === "BUSINESS" ? "business" : "standard";
    const response = await apiClient.post<{ message?: string }>(
      `/staff/kyc/${endpoint}/${kycId}/approve`,
      payload,
    );
    return response.data;
  },
  async rejectKyc(kycId: string, payload: RejectKycRequest, type: KycRecordType) {
    const endpoint = type === "BUSINESS" ? "business" : "standard";
    const response = await apiClient.post<{ message?: string }>(
      `/staff/kyc/${endpoint}/${kycId}/reject`,
      payload,
    );
    return response.data;
  },
  async reviewStep(kycId: string, payload: ReviewKycStepRequest, type: KycRecordType) {
    const endpoint = type === "BUSINESS" ? "business" : "standard";
    const response = await apiClient.patch<{ message?: string }>(
      `/staff/kyc/${endpoint}/${kycId}/step`,
      payload,
    );
    return response.data;
  },
};
