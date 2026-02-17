import { cookies } from "next/headers";
import { PendingRedemption } from "@/types/pending-redemptions";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching pending redemptions data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const pendingRedemptionsServerService = {
  /**
   * Get all pending redemptions (server-side)
   */
  getAllPendingRedemptions: async (): Promise<PendingRedemption[]> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore
        .getAll()
        .map((cookie) => `${cookie.name}=${cookie.value}`)
        .join("; ");

      const response = await fetch(
        `${API_BASE_URL}/staff/redemptions/pending`,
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
        // If unauthorized, return empty array instead of throwing
        if (response.status === 401) {
          console.warn("Unauthorized access to pending redemptions");
          return [];
        }
        
        // Log the error but don't crash the page
        const errorText = await response.text();
        console.error(
          `Failed to fetch pending redemptions: ${response.status} ${response.statusText}`,
          errorText
        );
        
        // Return empty array for server errors to prevent page crash
        if (response.status >= 500) {
          return [];
        }
        
        throw new Error(
          `Failed to fetch pending redemptions: ${response.statusText}`
        );
      }

      const data = await response.json();

      // Handle API response format
      interface ApiRedemptionResponse {
        redemptions: Array<{
          id: string;
          user: {
            id: string;
            email: string;
            name: string;
            kycStatus: string;
          };
          cryptoAmount: number;
          fiatAmount: number;
          processingFee: number;
          currency: string;
          fromWallet: {
            address: string;
          };
          toAccount: {
            type: string;
            provider: string;
            accountNumber: string;
            accountName: string;
          } | null;
          chainId: string;
          userTxHash: string;
          blockExplorer: string;
          receivedAt: string | null;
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

      const apiResponse = data as ApiRedemptionResponse;
      if (!Array.isArray(apiResponse.redemptions)) {
        return [];
      }

      // Map API response to PendingRedemption format
      return apiResponse.redemptions.map((r) => {
        // Split user name into firstName and lastName
        const nameParts = r.user.name.split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";

        // Map account type
        const accountType =
          r.toAccount?.type === "BANK"
            ? "BANK"
            : r.toAccount?.type === "MOBILE_MONEY"
              ? "MOBILE_MONEY"
              : "BANK";

        return {
          id: r.id,
          userId: r.user.id,
          walletId: r.metadata.walletId || "",
          fiatAccountId: r.metadata.fiatAccountId || "",
          cryptoAmount: r.cryptoAmount.toString(),
          fiatAmount: r.fiatAmount.toString(),
          fiatCurrency: r.currency,
          exchangeRate: r.metadata.exchangeRate?.toString() || "0",
          processingFee: r.processingFee.toString(),
          totalFee: r.processingFee.toString(), // Assuming processingFee is total fee
          redeemMethod: accountType === "BANK" ? "BANK_TRANSFER" : "MOBILE_MONEY",
          chainId: r.chainId,
          userTxHash: r.userTxHash || "",
          userTxBlockNumber: r.metadata.userTxBlockNumber || 0,
          status: "PENDING" as const,
          receivedAt: r.receivedAt || r.createdAt,
          description: `Redemption of ${r.cryptoAmount} sGHS to ${r.currency} ${r.fiatAmount}`,
          createdAt: r.createdAt,
          user: {
            email: r.user.email,
            firstName,
            lastName,
          },
          wallet: {
            address: r.fromWallet.address,
          },
          fiatAccount: r.toAccount
            ? {
                type: accountType,
                provider: r.toAccount.provider,
                accountNumber: r.toAccount.accountNumber,
                accountName: r.toAccount.accountName,
              }
            : {
                type: "BANK" as const,
                provider: "",
                accountNumber: "",
                accountName: "",
              },
        } as PendingRedemption;
      });
    } catch (error) {
      // Log error but return empty array to prevent page crash
      console.error("Error fetching pending redemptions:", error);
      return [];
    }
  },
};

