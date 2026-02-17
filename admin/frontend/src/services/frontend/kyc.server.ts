import { cookies } from "next/headers";
import { KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { FailedVerification } from "@/app/(main)/platform/frontend/kyc-aml/failed-verifications/_components/schema";
import { KycDetails } from "@/services/frontend/kyc.service";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching KYC/AML data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const kycServerService = {
  /**
   * Get KYC/AML Overview data (server-side)
   * Uses new endpoint: GET /staff/kyc/stats
   */
  getKycAmlOverview: async (): Promise<KycAmlOverview | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/staff/kyc/stats`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
    });

    if (!response.ok) {
      // Handle 401 (Unauthorized) gracefully - return null instead of throwing
      if (response.status === 401) {
        console.warn("Unauthorized: Failed to fetch KYC/AML overview (401)");
        return null;
      }
      // For server errors (500+), log and return null to prevent page crash
      if (response.status >= 500) {
        console.error(
          `Server error: Failed to fetch KYC/AML overview (${response.status}): ${response.statusText}`
        );
        return null;
      }
      // For client errors (400-499, excluding 401), throw to surface the issue
      throw new Error(
        `Failed to fetch KYC/AML overview: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Transform backend response to match frontend schema
    const standard = data.standard || {};
    const business = data.business || {};
    const combined = data.combined || {};
    
    const totalApplications = combined.total || 0;
    const individualKyc = standard.total || 0;
    const businessKyc = business.total || 0;
    const pending = combined.pending || 0;
    const inProgress = (standard.inProgress || 0) + (business.inProgress || 0);
    const verified = combined.approved || 0;
    const rejected = combined.rejected || 0;
    
    // Calculate compliance rate (verified / total * 100)
    const complianceRate = totalApplications > 0 
      ? ((verified / totalApplications) * 100).toFixed(1)
      : 0;
    
    return {
      summary: {
        totalApplications,
        individualKyc,
        businessKyc,
        pending,
        inProgress,
        verified,
        rejected,
        averageProcessingTime: "0 days", // TODO: Calculate from actual data
        complianceRate: parseFloat(complianceRate as string),
      },
      statusBreakdown: {
        pending: {
          count: pending,
          percentage: totalApplications > 0 ? parseFloat(((pending / totalApplications) * 100).toFixed(1)) : 0,
          individual: standard.pending || 0,
          business: business.pending || 0,
        },
        inProgress: {
          count: inProgress,
          percentage: totalApplications > 0 ? parseFloat(((inProgress / totalApplications) * 100).toFixed(1)) : 0,
          individual: standard.inProgress || 0,
          business: business.inProgress || 0,
        },
        verified: {
          count: verified,
          percentage: totalApplications > 0 ? parseFloat(((verified / totalApplications) * 100).toFixed(1)) : 0,
          individual: standard.approved || 0,
          business: business.approved || 0,
        },
        rejected: {
          count: rejected,
          percentage: totalApplications > 0 ? parseFloat(((rejected / totalApplications) * 100).toFixed(1)) : 0,
          individual: standard.rejected || 0,
          business: business.rejected || 0,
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
  },

  /**
   * Get approved verifications (server-side)
   * Uses new endpoints: GET /staff/kyc/standard/approved and GET /staff/kyc/business/approved
   */
  getApprovedVerifications: async (): Promise<ApprovedVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    // Fetch both standard and business approved verifications
    const [standardResponse, businessResponse] = await Promise.all([
      fetch(
        `${API_BASE_URL}/staff/kyc/standard/approved?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
      fetch(
        `${API_BASE_URL}/staff/kyc/business/approved?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
    ]);

    const standardData = standardResponse.ok
      ? (await standardResponse.json())?.data || []
      : [];
    const businessData = businessResponse.ok
      ? (await businessResponse.json())?.data || []
      : [];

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
  },

  /**
   * Get pending verifications (server-side)
   * Uses new endpoints: GET /staff/kyc/standard/pending and GET /staff/kyc/business/pending
   */
  getPendingVerifications: async (): Promise<PendingVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    // Fetch both standard and business pending verifications
    const [standardResponse, businessResponse] = await Promise.all([
      fetch(
        `${API_BASE_URL}/staff/kyc/standard/pending?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
      fetch(
        `${API_BASE_URL}/staff/kyc/business/pending?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
    ]);

    const standardData = standardResponse.ok
      ? (await standardResponse.json())?.data || []
      : [];
    const businessData = businessResponse.ok
      ? (await businessResponse.json())?.data || []
      : [];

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
  },

  /**
   * Get KYC details by ID (server-side)
   * Uses new endpoints: GET /staff/kyc/standard/:id or GET /staff/kyc/business/:id
   * Tries standard first, then business if not found
   */
  getKycDetailsById: async (
    kycRecordId: string,
    type?: "INDIVIDUAL" | "BUSINESS",
  ): Promise<KycDetails> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    // If type is provided, use it directly
    if (type === "BUSINESS") {
      const response = await fetch(
        `${API_BASE_URL}/staff/kyc/business/${kycRecordId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch business KYC details: ${response.statusText}`
        );
      }

      const data = await response.json();
      return { ...data, type: "BUSINESS" };
    }

    // Try standard first (most common)
    try {
      const response = await fetch(
        `${API_BASE_URL}/staff/kyc/standard/${kycRecordId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      );

      if (response.ok) {
        const data = await response.json();
        return { ...data, type: "INDIVIDUAL" }; // Keep INDIVIDUAL for frontend schema compatibility
      }

      // If standard fails with 404, try business
      if (response.status === 404 && type !== "INDIVIDUAL") {
        const businessResponse = await fetch(
          `${API_BASE_URL}/staff/kyc/business/${kycRecordId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Cookie: cookieHeader,
            },
            next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
          }
        );

        if (!businessResponse.ok) {
          throw new Error(
            `Failed to fetch KYC details: ${businessResponse.statusText}`
          );
        }

        const data = await businessResponse.json();
        return { ...data, type: "BUSINESS" };
      }

      throw new Error(`Failed to fetch KYC details: ${response.statusText}`);
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get failed/rejected verifications (server-side)
   * Uses new endpoints: GET /staff/kyc/standard/rejected and GET /staff/kyc/business/rejected
   */
  getFailedVerifications: async (): Promise<FailedVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    // Fetch both standard and business rejected verifications
    const [standardResponse, businessResponse] = await Promise.all([
      fetch(
        `${API_BASE_URL}/staff/kyc/standard/rejected?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
      fetch(
        `${API_BASE_URL}/staff/kyc/business/rejected?page=1&limit=100`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        }
      ).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
    ]);

    const standardData = standardResponse.ok
      ? (await standardResponse.json())?.data || []
      : [];
    const businessData = businessResponse.ok
      ? (await businessResponse.json())?.data || []
      : [];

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
  },
};

