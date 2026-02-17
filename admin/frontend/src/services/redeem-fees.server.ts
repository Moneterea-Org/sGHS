import { cookies } from "next/headers";
import { RedeemFee } from "@/types/redeem-fees";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching redeem fees data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const redeemFeesServerService = {
  /**
   * Get all redeem fees (server-side)
   */
  getFees: async (): Promise<RedeemFee[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/staff/redemptions/fees`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch redeem fees: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },
};

