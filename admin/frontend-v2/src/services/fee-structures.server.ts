import { cookies } from "next/headers";
import type { FeeStructure } from "@/lib/api/fee-structures";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

/**
 * Server-side service for fetching fee structures
 * This runs in Server Components and uses cookies for authentication
 */
export const feeStructuresServerService = {
  /**
   * Get all fee structures (server-side)
   */
  getAll: async (): Promise<FeeStructure[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    // Retry once on server error to improve resiliency
    const MAX_RETRIES = 1;
    const delayMs = 200;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const response = await fetch(`${API_BASE_URL}/staff/redemptions/fees`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
      });

      let data: any;
      try { data = await response.json(); } catch { data = undefined; }

      if (response.ok) {
        return data;
      }

      // Retry on server error
      if (response.status >= 500 && attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }

      if (response.status === 401) {
        throw new Error("Unauthorized - Please log in again");
      }
      const status = response.status;
      const detail = data?.message ?? data?.error;
      const base = `Failed to fetch fee structures${status ? ` (status ${status})` : ''}`;
      const message = detail ? `: ${detail}` : '';
      // Do not crash consumer on server error; return empty list as fallback
      if (process.env.NODE_ENV === "development") {
        console.error(base + message);
      }
      return [];
    }
    // Fallback in case loop completes without a return (defensive)
    return [];
  },
};
