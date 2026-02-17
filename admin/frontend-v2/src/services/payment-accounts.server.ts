import { cookies } from "next/headers";
import type { PaymentAccount, PaymentMethod } from "@/lib/api/payment-accounts";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

export const paymentAccountsServerService = {
  getAll: async (paymentMethod?: PaymentMethod, includeInactive?: boolean): Promise<PaymentAccount[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");

    const params = new URLSearchParams();
    if (paymentMethod) params.append("paymentMethod", paymentMethod);
    if (includeInactive) params.append("includeInactive", "true");

    const response = await fetch(
      `${API_BASE_URL}/payment-accounts?${params.toString()}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json", Cookie: cookieHeader },
        cache: "no-store", // Always fresh
      },
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized - Please log in again");
      }
      throw new Error(`Failed to fetch payment accounts: ${response.statusText}`);
    }

    return response.json();
  },
};

