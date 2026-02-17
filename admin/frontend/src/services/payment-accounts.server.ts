import { cookies } from "next/headers";
import { PaymentAccount, PaymentMethod } from "@/types/payment-accounts";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching payment accounts data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const paymentAccountsServerService = {
  /**
   * Get all payment accounts (server-side)
   */
  getAll: async (
    paymentMethod?: PaymentMethod,
    includeInactive?: boolean
  ): Promise<PaymentAccount[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const params = new URLSearchParams();
    if (paymentMethod) {
      params.append("paymentMethod", paymentMethod);
    }
    if (includeInactive !== undefined) {
      params.append("includeInactive", includeInactive.toString());
    }

    const url = `${API_BASE_URL}/payment-accounts${
      params.toString() ? `?${params.toString()}` : ""
    }`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch payment accounts: ${response.statusText}`
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },
};

