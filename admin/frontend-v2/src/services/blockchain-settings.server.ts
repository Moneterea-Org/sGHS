import { cookies } from "next/headers";
import type { BlockchainSettingsResponse } from "@/lib/api/blockchain-settings";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

/**
 * Server-side service for fetching blockchain settings
 * This runs in Server Components and uses cookies for authentication
 */
export const blockchainSettingsServerService = {
  /**
   * Get blockchain settings (server-side)
   */
  getSettings: async (): Promise<BlockchainSettingsResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/settings/blockchain`, {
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
      throw new Error(`Failed to fetch blockchain settings: ${response.statusText}`);
    }

    return await response.json();
  },
};

