import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SecuritySettings, SecurityPolicy } from "@/types/settings/security";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching security settings
 * Fetches from backend /auth-policy endpoints
 */
export const securitySettingsServerService = {
  /**
   * Get all security policies (server-side)
   * Backend endpoint: GET /api/auth-policy
   */
  getSettings: async (): Promise<SecuritySettings> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/auth-policy`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Redirect to login page when unauthorized
        redirect("/auth/login");
      }
      throw new Error(`Failed to fetch security policies: ${response.statusText}`);
    }

    const policies: SecurityPolicy[] = await response.json();

    // Find SUPER_ADMIN and NORMAL_STAFF policies
    const superAdmin = policies.find((p) => p.type === "SUPER_ADMIN");
    const normalStaff = policies.find((p) => p.type === "NORMAL_STAFF");

    if (!superAdmin || !normalStaff) {
      throw new Error("Security policies not found. Please ensure policies are initialized.");
    }

    return {
      superAdmin,
      normalStaff,
    };
  },

  /**
   * Get security policy by type (server-side)
   * Backend endpoint: GET /api/auth-policy/:type
   */
  getPolicyByType: async (type: "super_admin" | "normal_staff"): Promise<SecurityPolicy> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/auth-policy/${type}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Redirect to login page when unauthorized
        redirect("/auth/login");
      }
      if (response.status === 404) {
        throw new Error(`Security policy for ${type} not found`);
      }
      throw new Error(`Failed to fetch security policy: ${response.statusText}`);
    }

    return await response.json();
  },
};
