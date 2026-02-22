// lib/api/wallets.server.ts
import { cookies } from "next/headers";
import { type Wallet, type Chain } from "./wallets";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch wallets
 * Used in server components for initial data loading
 */
export async function getWalletsServer(): Promise<Wallet[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const response = await fetch(`${API_BASE_URL}/wallet`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch wallets: ${response.statusText}`);
  }

  const data = await response.json();
  // API may return array directly or object with wallets property
  if (Array.isArray(data)) {
    return data;
  }
  return data.wallets || [];
}

/**
 * Server-side function to fetch active chains
 * Used in server components for initial data loading
 */
export async function getActiveChainsServer(): Promise<Chain[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const response = await fetch(`${API_BASE_URL}/blockchain-config/active-chains`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch active chains: ${response.statusText}`);
  }

  const data = await response.json();
  // API may return array directly or object with chains property
  if (Array.isArray(data)) {
    return data.filter((chain) => chain.isActive);
  }
  return (data.chains || []).filter((chain: Chain) => chain.isActive);
}
