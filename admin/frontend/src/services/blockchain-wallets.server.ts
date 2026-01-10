import { cookies } from "next/headers";
import { ChainWalletStatus } from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const blockchainWalletsServerService = {
  /**
   * Get wallet status for all chains (server-side)
   */
  getAllChainsWalletStatus: async (): Promise<ChainWalletStatus[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/staff/blockchain-config/wallets/status`,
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
      if (response.status === 401) {
        return [];
      }
      throw new Error(
        `Failed to fetch wallet status: ${response.statusText}`
      );
    }

    return await response.json();
  },

  /**
   * Get active chains (server-side)
   */
  getActiveChains: async (): Promise<ActiveChain[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/staff/blockchain-config/active-chains`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS,
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        return [];
      }
      throw new Error(
        `Failed to fetch active chains: ${response.statusText}`
      );
    }

    return await response.json();
  },
};

