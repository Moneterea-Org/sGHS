// lib/api/stats.server.ts
import { cookies } from "next/headers";
import { type TransactionStatsResponse } from "./stats";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch transaction statistics
 * Used in server components for initial data loading
 */
export async function getStatsServer(): Promise<TransactionStatsResponse | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/transactions/fiat/stats`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 401) return null;
      throw new Error(`Failed to fetch stats: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching stats:", error);
    return null;
  }
}

