// lib/api/blockchain-config.server.ts
import { cookies } from "next/headers";
import { type BurnAddress } from "./blockchain-config";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch burn addresses
 * Used in server components for initial data loading
 */
export async function getBurnAddressesServer(): Promise<BurnAddress[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const response = await fetch(`${API_BASE_URL}/blockchain-config/burn-addresses`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch burn addresses: ${response.statusText}`);
  }

  const data = await response.json();
  // API may return array directly
  if (Array.isArray(data)) {
    return data.filter((addr) => addr.isActive);
  }
  return (data.addresses || data || []).filter((addr: BurnAddress) => addr.isActive);
}

