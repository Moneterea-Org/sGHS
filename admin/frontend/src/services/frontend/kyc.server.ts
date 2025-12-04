import { cookies } from "next/headers";
import { KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
import { ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { FailedVerification } from "@/app/(main)/platform/frontend/kyc-aml/failed-verifications/_components/schema";
import { KycDetails } from "@/services/frontend/kyc.service";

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
   */
  getKycAmlOverview: async (): Promise<KycAmlOverview | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/kyc/staff/overview`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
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

    return response.json();
  },

  /**
   * Get approved verifications (server-side)
   */
  getApprovedVerifications: async (): Promise<ApprovedVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/kyc/staff/approved?page=1&limit=100`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store", // Always fetch fresh data
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch approved verifications: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle different response formats
    let result: ApprovedVerification[] = [];

    if (Array.isArray(data)) {
      result = data;
    } else if (data && typeof data === "object") {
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

    return Array.isArray(result) ? result : [];
  },

  /**
   * Get pending verifications (server-side)
   */
  getPendingVerifications: async (): Promise<PendingVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/kyc/staff/pending?page=1&limit=100`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store", // Always fetch fresh data
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch pending verifications: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle different response formats
    let result: PendingVerification[] = [];

    if (Array.isArray(data)) {
      result = data;
    } else if (data && typeof data === "object") {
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

    return Array.isArray(result) ? result : [];
  },

  /**
   * Get KYC details by ID (server-side)
   */
  getKycDetailsById: async (kycRecordId: string): Promise<KycDetails> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/kyc/staff/${kycRecordId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch KYC details: ${response.statusText}`
      );
    }

    return response.json();
  },

  /**
   * Get failed verifications (server-side)
   */
  getFailedVerifications: async (): Promise<FailedVerification[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/kyc/staff/failed?page=1&limit=100`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store", // Always fetch fresh data
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch failed verifications: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle different response formats
    let result: FailedVerification[] = [];

    if (Array.isArray(data)) {
      result = data;
    } else if (data && typeof data === "object") {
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

    return Array.isArray(result) ? result : [];
  },
};

