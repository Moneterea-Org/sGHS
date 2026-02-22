import { cookies } from "next/headers";
import type { DashboardDataResponse } from "@/lib/api/dashboard";

// Server-side only: use API_SERVER_URL (e.g. Railway internal URL) to avoid 502 via public proxy
const API_BASE_URL =
  process.env.API_SERVER_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:40000/api";

/**
 * Server-side service for fetching dashboard data
 * This runs in Server Components and uses cookies for authentication
 */
export const dashboardServerService = {
  /**
   * Get dashboard data (server-side)
   */
  getDashboardData: async (): Promise<DashboardDataResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/dashboard`, {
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
      throw new Error(`Failed to fetch dashboard data: ${response.statusText}`);
    }

    return await response.json();
  },
};

