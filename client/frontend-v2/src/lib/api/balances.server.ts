// lib/api/balances.server.ts
import { cookies } from "next/headers";
import { type BalancesResponse } from "./balances";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch user balances
 * Used in server components for initial data loading
 */
export async function getBalancesServer(): Promise<BalancesResponse | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/users/balances`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 401) return null;
      throw new Error(`Failed to fetch balances: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching balances:", error);
    return null;
  }
}

