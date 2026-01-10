import { cookies } from "next/headers";
import { BlockchainSettings } from "@/types/settings/blockchain";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const blockchainSettingsServerService = {
  getSettings: async (): Promise<BlockchainSettings | null> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore
        .getAll()
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join("; ");

      const response = await fetch(`${API_BASE_URL}/settings/blockchain`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Not authenticated - return null and let client handle it
          return null;
        }
        throw new Error(`Failed to fetch blockchain settings: ${response.statusText}`);
      }

      return await response.json();
    } catch (error: any) {
      // Handle network errors (backend not running, connection refused, etc.)
      if (error?.message?.includes('fetch failed') || error?.code === 'ECONNREFUSED' || error?.code === 'ENOTFOUND') {
        console.error('Backend server connection failed:', {
          url: `${API_BASE_URL}/settings/blockchain`,
          error: error.message,
          code: error.code,
        });
        // Return null instead of throwing - let the client-side handle it
        return null;
      }
      // Re-throw other errors
      throw error;
    }
  },
};

