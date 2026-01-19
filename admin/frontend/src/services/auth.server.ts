import { cookies } from "next/headers";

import { ValidatedStaff } from "@/types/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching auth data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const authServerService = {
  /**
   * Validate current session (server-side)
   */
  getCurrentStaff: async (): Promise<ValidatedStaff | null> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore
        .getAll()
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join("; ");

      const response = await fetch(`${API_BASE_URL}/auth/validate`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        if (response.status === 401) {
          return null; // Not authenticated
        }
        throw new Error(
          `Failed to validate current staff: ${response.status} ${response.statusText}`,
        );
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      // Handle network errors (backend not running, connection refused, etc.)
      if (error?.message?.includes('fetch failed') || error?.code === 'ECONNREFUSED' || error?.code === 'ENOTFOUND') {
        console.error('Backend server connection failed:', {
          url: `${API_BASE_URL}/auth/validate`,
          error: error.message,
          code: error.code,
        });
        // Return null instead of throwing - let the client-side handle auth
        return null;
      }
      // Re-throw other errors
      throw error;
    }
  },
};
