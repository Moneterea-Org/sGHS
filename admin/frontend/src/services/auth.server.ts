import { cookies } from "next/headers";

import { AuthStaff } from "@/types/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching auth data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const authServerService = {
  /**
   * Get current authenticated staff (server-side)
   */
  getCurrentStaff: async (): Promise<AuthStaff | null> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore
        .getAll()
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join("; ");

      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store", // Always fetch fresh data
      });

      if (!response.ok) {
        if (response.status === 401) {
          return null; // Not authenticated
        }
        throw new Error(`Failed to fetch current staff: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      // Handle network errors (backend not running, connection refused, etc.)
      if (error?.message?.includes('fetch failed') || error?.code === 'ECONNREFUSED' || error?.code === 'ENOTFOUND') {
        console.error('Backend server connection failed:', {
          url: `${API_BASE_URL}/auth/me`,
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
