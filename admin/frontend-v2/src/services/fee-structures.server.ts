import { cookies } from "next/headers";
import type { FeeStructure } from "@/lib/api/fee-structures";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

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

    const response = await fetch(`${API_BASE_URL}/staff/redemptions/fees`, {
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
      throw new Error(`Failed to fetch fee structures: ${response.statusText}`);
    }

    return await response.json();
  },
};

