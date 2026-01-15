// lib/api/payment-accounts.server.ts
import { cookies } from "next/headers";
import { type PaymentAccount, type PaymentMethod } from "./payment-accounts";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch payment accounts
 * Used in server components for initial data loading
 */
export async function getPaymentAccountsServer(
  paymentMethod?: PaymentMethod
): Promise<PaymentAccount[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

  const params = paymentMethod ? `?paymentMethod=${paymentMethod}` : "";
  const response = await fetch(`${API_BASE_URL}/payment-accounts${params}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store", // Always fresh
  });

  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch payment accounts: ${response.statusText}`);
  }

  return await response.json();
}

