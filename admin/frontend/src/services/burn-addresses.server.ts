import { cookies } from "next/headers";
import { BurnAddressesResponse } from "@/types/burn-addresses";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching burn addresses data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const burnAddressesServerService = {
  /**
   * Get all burn addresses (server-side)
   */
  getBurnAddresses: async (): Promise<BurnAddressesResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/staff/blockchain-config/burn-wallets`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch burn addresses: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Normalize response - API might return array or object
    if (Array.isArray(data)) {
      // Convert array to expected format
      const burnAddresses = data.map((item: any) => ({
        walletId: item.walletId, // Use walletId from backend
        chainId: item.chainId,
        chainName: item.chainName,
        address: item.address,
        isActive: item.isActive ?? true, // Default to true if not provided
        qrCode: item.qrCode, // Include qrCode if present
      }));

      // Combine instructions from all addresses or use first one's instructions
      const instructions = data[0]?.instructions
        ? Array.isArray(data[0].instructions)
          ? data[0].instructions.join("\n")
          : data[0].instructions
        : "";

      return {
        burnAddresses,
        instructions,
      };
    }

    // If already in expected format, return as is
    return data as BurnAddressesResponse;
  },
};

