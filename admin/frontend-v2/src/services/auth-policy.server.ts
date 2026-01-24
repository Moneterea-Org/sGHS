import { cookies } from "next/headers";
import type { SecurityPolicy } from "@/lib/api/auth-policy";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

/**
 * Server-side service for fetching security policies
 * This runs in Server Components and uses cookies for authentication
 */
export const authPolicyServerService = {
  /**
   * Get security policy by type (server-side)
   */
  getByType: async (type: "super-admin" | "normal-staff"): Promise<SecurityPolicy> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    // Map frontend type (with hyphens) to backend type (with underscores)
    const backendType = type === "super-admin" ? "super_admin" : "normal_staff";

    const response = await fetch(`${API_BASE_URL}/auth-policy/${backendType}`, {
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
      throw new Error(`Failed to fetch security policy: ${response.statusText}`);
    }

    return await response.json();
  },
};

