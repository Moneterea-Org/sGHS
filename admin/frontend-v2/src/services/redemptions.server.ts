import { cookies } from "next/headers";
import type { CompletedRedemptionsResponse, BurnedRedemptionsResponse } from "@/lib/api/redemptions";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

/**
 * Server-side service for fetching redemption data
 * This runs in Server Components and uses cookies for authentication
 */
export const redemptionsServerService = {
  /**
   * Get completed redemptions (server-side)
   */
  getCompletedRedemptions: async (params?: { limit?: number; offset?: number }): Promise<CompletedRedemptionsResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set("limit", params.limit.toString());
    if (params?.offset) searchParams.set("offset", params.offset.toString());

    const url = `${API_BASE_URL}/staff/redemptions/completed${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 401) {
        return {
          redemptions: [],
          pagination: {
            total: 0,
            limit: params?.limit ?? 50,
            offset: params?.offset ?? 0,
            hasMore: false,
          },
        };
      }
      throw new Error(`Failed to fetch completed redemptions: ${response.statusText}`);
    }

    return await response.json();
  },

  /**
   * Get burned redemptions (server-side)
   */
  getBurnedRedemptions: async (params?: { limit?: number; offset?: number }): Promise<BurnedRedemptionsResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set("limit", params.limit.toString());
    if (params?.offset) searchParams.set("offset", params.offset.toString());

    const url = `${API_BASE_URL}/staff/redemptions/burned${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 401) {
        return {
          redemptions: [],
          pagination: {
            total: 0,
            limit: params?.limit ?? 50,
            offset: params?.offset ?? 0,
            hasMore: false,
          },
        };
      }
      throw new Error(`Failed to fetch burned redemptions: ${response.statusText}`);
    }

    return await response.json();
  },
};

