import { cookies } from "next/headers";
import type { TierLimit, KycTier } from "@/lib/api/tier-limits";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

const ALL_TIERS: KycTier[] = [
  "TIER_1",
  "TIER_2",
  "TIER_3",
  "TIER_4",
  "TIER_5",
  "TIER_6",
  "TIER_7",
  "TIER_8",
  "TIER_9",
  "TIER_10",
];

/**
 * Server-side service for fetching tier limits
 * This runs in Server Components and uses cookies for authentication
 */
export const tierLimitsServerService = {
  /**
   * Get all tier limits (server-side)
   * Fetches all 10 tiers in parallel
   */
  getAll: async (): Promise<TierLimit[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    // Fetch all tiers in parallel
    const tierPromises = ALL_TIERS.map(async (tier) => {
      try {
        const response = await fetch(`${API_BASE_URL}/limits/tiers/${tier}`, {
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
          // If tier doesn't exist, return default structure
          return {
            id: "",
            tier,
            minimumDeposit: 0,
            singleMint: 0,
            dailyMint: 0,
            monthlyMint: 0,
            singleRedemption: 0,
            dailyRedemption: 0,
            monthlyRedemption: 0,
            isActive: false,
          } as TierLimit;
        }

        return await response.json();
      } catch (error) {
        // Return default structure on error
        return {
          id: "",
          tier,
          minimumDeposit: 0,
          singleMint: 0,
          dailyMint: 0,
          monthlyMint: 0,
          singleRedemption: 0,
          dailyRedemption: 0,
          monthlyRedemption: 0,
          isActive: false,
        } as TierLimit;
      }
    });

    return await Promise.all(tierPromises);
  },
};

