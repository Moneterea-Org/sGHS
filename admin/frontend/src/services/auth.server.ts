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
    const cookieStore = await cookies();
    const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

    // If no cookie, return null immediately
    if (!sghsStaffId) {
      return null;
    }

    // Build cookie header from Next.js cookie store
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store", // Always fetch fresh data
        // Note: credentials: 'include' is not needed for server-side fetch
        // as we're manually setting the Cookie header
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Session is invalid - return null but don't delete cookie
          // The backend handles cookie clearing on logout
          return null;
        }
        throw new Error(`Failed to fetch current staff: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      // If fetch fails (network error, etc.), don't throw
      // Just return null - the cookie might still be valid
      console.error("Failed to fetch current staff:", error);
      return null;
    }
  },
};

