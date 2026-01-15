// lib/api/redeems.server.ts
import { cookies } from "next/headers";
import { type Redemption, type RedemptionStatus } from "./redeems";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch redemptions
 * Used in server components for initial data loading
 */
export async function getRedemptionsServer(status?: RedemptionStatus): Promise<Redemption[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const params = status ? `?status=${status}` : "";
  const response = await fetch(`${API_BASE_URL}/transactions/redeem/redemptions${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch redemptions: ${response.statusText}`);
  }

  const data = await response.json();
  return data.redemptions || [];
}

