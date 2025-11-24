export interface KycAmlOverview {
  summary: {
    totalApplications: number;
    individualKyc: number;
    businessKyc: number;
    pending: number;
    inProgress: number;
    verified: number;
    rejected: number;
    averageProcessingTime: string;
    complianceRate: number;
  };
  statusBreakdown: {
    pending: {
      count: number;
      percentage: number;
      individual: number;
      business: number;
    };
    inProgress: {
      count: number;
      percentage: number;
      individual: number;
      business: number;
    };
    verified: {
      count: number;
      percentage: number;
      individual: number;
      business: number;
    };
    rejected: {
      count: number;
      percentage: number;
      individual: number;
      business: number;
    };
  };
  kycTierDistribution?: {
    tier1: {
      count: number;
      percentage: number;
      label: string;
    };
    tier2: {
      count: number;
      percentage: number;
      label: string;
    };
    tier3: {
      count: number;
      percentage: number;
      label: string;
    };
  };
  riskRatingDistribution: {
    low: {
      count: number;
      percentage: number;
      label: string;
    };
    medium: {
      count: number;
      percentage: number;
      label: string;
    };
    high: {
      count: number;
      percentage: number;
      label: string;
    };
    prohibited: {
      count: number;
      percentage: number;
      label: string;
    };
  };
  verificationStepCompletion?: {
    individual: {
      documentValidation: number;
      faceMatch: number;
      sanctionsScreening: number;
      addressValidation: number;
      riskScoring: number;
      approvalAudit: number;
    };
    business: {
      businessRegistration: number;
      companyDocuments: number;
      directorsKyc: number;
      uboVerification: number;
      businessAddress: number;
      sanctionsScreening: number;
      businessActivity: number;
      riskAssessment: number;
    };
  };
  processingTimeMetrics: {
    individual: {
      average: string;
      median: string;
      fastest: string;
      slowest: string;
      averageDays?: number;
    };
    business: {
      average: string;
      median: string;
      fastest: string;
      slowest: string;
      averageDays?: number;
    };
  };
  recentSubmissions: Array<{
    id: string;
    userId: string;
    type: "INDIVIDUAL" | "BUSINESS";
    name: string;
    email: string;
    status: "PENDING" | "IN_PROGRESS" | "VERIFIED" | "REJECTED";
    tier?: string;
    riskRating: string;
    submittedAt: string;
    verifiedAt?: string | null;
    rejectedAt?: string | null;
    rejectionReason?: string | null;
    progress: number;
  }>;
  monthlyTrends?: Array<{
    month: string;
    submitted: number;
    verified: number;
    rejected: number;
  }>;
  sanctionsCheckStatus?: {
    clear: number;
    pending: number;
    match: number;
    underReview: number;
  };
  complianceMetrics?: {
    kycCompleteness: number;
    documentVerificationRate: number;
    sanctionsScreeningRate: number | string;
    riskAssessmentCoverage: number | string;
  };
}

