// lib/api/mints.server.ts
import { cookies } from "next/headers";
import { type Mint, type MintStatus } from "./mints";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch mints
 * Used in server components for initial data loading
 */
export async function getMintsServer(params?: { limit?: number; offset?: number; status?: MintStatus }): Promise<Mint[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.set("limit", params.limit.toString());
  if (params?.offset) searchParams.set("offset", params.offset.toString());
  if (params?.status) searchParams.set("status", params.status);

  const queryString = searchParams.toString();
  const url = `${API_BASE_URL}/transactions/token/mints${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch mints: ${response.statusText}`);
  }

  const data = await response.json();
  return data.transactions || [];
}

