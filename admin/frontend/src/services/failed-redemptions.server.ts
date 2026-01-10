import { cookies } from "next/headers";
import { FailedRedemption } from "./failed-redemptions.service";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching failed redemptions data
 * This runs in Server Components and uses cookies for authentication
 */
export const failedRedemptionsServerService = {
  /**
   * Get all failed redemptions (server-side)
   */
  getAllFailedRedemptions: async (): Promise<FailedRedemption[]> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore
        .getAll()
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join("; ");

      const response = await fetch(
        `${API_BASE_URL}/staff/redemptions/failed`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieHeader,
          },
          next: CACHE_CONFIG.DETAILS, // Cache for 30 seconds
        }
      );

      if (!response.ok) {
        // If unauthorized, return empty array instead of throwing
        if (response.status === 401) {
          console.warn("Unauthorized access to failed redemptions");
          return [];
        }
        
        // Log the error but don't crash the page
        const errorText = await response.text();
        console.error(
          `Failed to fetch failed redemptions: ${response.status} ${response.statusText}`,
          errorText
        );
        
        // Return empty array for server errors to prevent page crash
        if (response.status >= 500) {
          return [];
        }
        
        throw new Error(
          `Failed to fetch failed redemptions: ${response.statusText}`
        );
      }

      const data = await response.json();

      // Handle API response format
      interface ApiRedemptionResponse {
        redemptions: FailedRedemption[];
        pagination: {
          total: number;
          limit: number;
          offset: number;
          hasMore: boolean;
        };
      }

      const apiData = data as ApiRedemptionResponse;

      if (!apiData || !apiData.redemptions) {
        console.warn("Invalid API response format for failed redemptions");
        return [];
      }

      return apiData.redemptions || [];
    } catch (error) {
      console.error("Error fetching failed redemptions server-side:", error);
      // Return empty array on error to prevent page crash
      return [];
    }
  },
};

