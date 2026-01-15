// lib/api/fiat-accounts.server.ts
import { cookies } from "next/headers";
import { type FiatAccount, type FiatAccountType } from "./fiat-accounts";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch fiat accounts
 * Used in server components for initial data loading
 */
export async function getFiatAccountsServer(type?: FiatAccountType): Promise<FiatAccount[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const params = type ? `?type=${type}` : "";
  const response = await fetch(`${API_BASE_URL}/fiat-accounts${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch fiat accounts: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Server-side function to fetch default fiat account by type
 */
export async function getDefaultFiatAccountServer(type: FiatAccountType): Promise<FiatAccount | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const response = await fetch(`${API_BASE_URL}/fiat-accounts/default/${type}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    if (response.status === 401) return null;
    throw new Error(`Failed to fetch default fiat account: ${response.statusText}`);
  }

  return await response.json();
}
