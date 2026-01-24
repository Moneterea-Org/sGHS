import { cookies } from "next/headers";
import type { KycStatsResponse } from "@/lib/api/kyc";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

/**
 * Server-side service for fetching KYC statistics
 * This runs in Server Components and uses cookies for authentication
 */
export const kycServerService = {
  /**
   * Get KYC statistics (server-side)
   */
  getStats: async (): Promise<KycStatsResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/staff/kyc/stats`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized - Please log in again");
      }
      throw new Error(`Failed to fetch KYC stats: ${response.statusText}`);
    }

    return await response.json();
  },
};

