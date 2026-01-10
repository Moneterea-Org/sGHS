import { cookies } from "next/headers";
import { TierLevel, TierDetails } from "@/types/tier-limits";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching tier limits data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const tierLimitsServerService = {
  /**
   * Get tier details (server-side)
   */
  getTierDetails: async (tier: TierLevel): Promise<TierDetails | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/limits/tiers/${tier}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch tier details: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  },

  /**
   * Get all tier details (server-side) - fetches all three tiers in parallel
   */
  getAllTierDetails: async (): Promise<Record<TierLevel, TierDetails | null>> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const [tier1Response, tier2Response, tier3Response] = await Promise.allSettled([
      fetch(`${API_BASE_URL}/limits/tiers/TIER_1`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
      }),
      fetch(`${API_BASE_URL}/limits/tiers/TIER_2`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
      }),
      fetch(`${API_BASE_URL}/limits/tiers/TIER_3`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
      }),
    ]);

    const parseTierResponse = async (
      result: PromiseSettledResult<Response>
    ): Promise<TierDetails | null> => {
      if (result.status === "rejected") return null;
      if (!result.value.ok) {
        if (result.value.status === 404) return null;
        return null;
      }
      try {
        return await result.value.json();
      } catch {
        return null;
      }
    };

    const [tier1, tier2, tier3] = await Promise.all([
      parseTierResponse(tier1Response),
      parseTierResponse(tier2Response),
      parseTierResponse(tier3Response),
    ]);

    return {
      TIER_1: tier1,
      TIER_2: tier2,
      TIER_3: tier3,
    };
  },
};

