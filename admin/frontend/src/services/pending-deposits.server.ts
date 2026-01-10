import { cookies } from "next/headers";
import { PendingDeposit } from "@/types/pending-deposits";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching pending deposits data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const pendingDepositsServerService = {
  /**
   * Get all pending deposits (server-side)
   */
  getAllPendingDeposits: async (): Promise<PendingDeposit[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/fiat-transactions/deposits/pending`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.DETAILS, // Cache for 30 seconds
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch pending deposits: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle API response format
    interface ApiDepositResponse {
      deposits: Array<{
        id: string;
        user: {
          id: string;
          email: string;
          name: string;
          phone: string;
        };
        amount: number;
        currency: string;
        paymentMethod: string;
        paymentReference: string;
        fiatAccount: {
          accountName: string;
          accountNumber: string;
          provider: string;
          type: string;
        };
        status: string;
        createdAt: string;
        metadata: Record<string, any>;
      }>;
      pagination?: {
        total: number;
        limit: number;
        offset: number;
        hasMore: boolean;
      };
    }

    // Map API response to PendingDeposit
    function mapApiDepositToPendingDeposit(
      apiDeposit: ApiDepositResponse["deposits"][0]
    ): PendingDeposit {
      // Split user name into firstName and lastName
      const nameParts = apiDeposit.user.name.split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      // Map payment method
      const paymentMethod =
        apiDeposit.paymentMethod === "BANK_TRANSFER"
          ? "BANK"
          : apiDeposit.paymentMethod === "MOBILE_MONEY"
            ? "MOBILE_MONEY"
            : null;

      return {
        id: apiDeposit.id,
        fiatAccountId: apiDeposit.metadata.userFiatAccountId || "",
        userId: apiDeposit.user.id,
        type: "DEPOSIT",
        amount: apiDeposit.amount.toString(),
        currency: apiDeposit.currency,
        paymentMethod: paymentMethod,
        balanceBefore: "0", // Not provided in API
        balanceAfter: "0", // Not provided in API
        reference: apiDeposit.paymentReference,
        description: `Deposit via ${
          paymentMethod === "BANK" ? "Bank Transfer" : "Mobile Money"
        }`,
        status: apiDeposit.status as
          | "PENDING"
          | "COMPLETED"
          | "FAILED"
          | "CANCELLED",
        metadata: {
          userId: apiDeposit.user.id,
          fiatAmount: apiDeposit.amount,
          initiatedAt:
            apiDeposit.metadata.submittedAt || apiDeposit.createdAt,
          fiatAccountId: apiDeposit.metadata.userFiatAccountId || "",
          paymentMethod: paymentMethod || "BANK",
          paymentAccountId: apiDeposit.metadata.paymentAccountId || "",
          userReferenceNumber:
            apiDeposit.metadata.userProvidedReference || null,
          paymentAccountNumber:
            apiDeposit.metadata.paymentAccountNumber || "",
          paymentAccountProvider:
            apiDeposit.metadata.paymentProvider ||
            apiDeposit.fiatAccount.provider,
        },
        createdAt: apiDeposit.createdAt,
        completedAt: null,
        failedAt: null,
        cancelledAt: null,
        businessProfileId: null,
        user: {
          id: apiDeposit.user.id,
          firstName,
          lastName,
          email: apiDeposit.user.email,
        },
        fiatAccount: {
          accountName: apiDeposit.fiatAccount.accountName,
          accountNumber: apiDeposit.fiatAccount.accountNumber,
        },
      };
    }

    // Extract deposits array and map to expected format
    const apiResponse = data as ApiDepositResponse;
    const deposits = apiResponse.deposits || [];
    const mappedDeposits = deposits.map(mapApiDepositToPendingDeposit);

    return Array.isArray(mappedDeposits) ? mappedDeposits : [];
  },
};

