import { cookies } from "next/headers";
import { PendingRedemption } from "@/types/pending-redemptions";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

interface ApiRedemptionResponse {
  redemptions: Array<{
    id: string;
    user: {
      id: string;
      email: string;
      name: string;
    };
    cryptoAmount: number;
    fiatAmount: number;
    processingFee: number;
    currency: string;
    fromWallet: {
      address: string;
    };
    toAccount?: {
      type: string;
      provider: string;
      accountNumber: string;
      accountName: string;
    } | null;
    status: string;
    redeemMethod: string;
    chainId: string;
    userTxHash: string;
    receivedAt: string | null;
    createdAt: string;
    metadata: any;
  }>;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export const initiatedRedemptionsServerService = {
  getAllInitiatedRedemptions: async (): Promise<PendingRedemption[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/staff/redemptions/initiated`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      if (response.status === 401) {
        return [];
      }
      throw new Error(`Failed to fetch initiated redemptions: ${response.statusText}`);
    }

    const data = (await response.json()) as ApiRedemptionResponse;
    if (!Array.isArray(data.redemptions)) {
      return [];
    }

    // Map API response to PendingRedemption format
    return data.redemptions.map((r) => {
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
        walletId: r.metadata?.walletId || "",
        fiatAccountId: r.metadata?.fiatAccountId || "",
        cryptoAmount: r.cryptoAmount.toString(),
        fiatAmount: r.fiatAmount.toString(),
        fiatCurrency: r.currency,
        exchangeRate: r.metadata?.exchangeRate?.toString() || "0",
        processingFee: r.processingFee.toString(),
        totalFee: r.processingFee.toString(),
        redeemMethod: accountType === "BANK" ? "BANK_TRANSFER" : "MOBILE_MONEY",
        chainId: r.chainId,
        userTxHash: r.userTxHash || "",
        userTxBlockNumber: r.metadata?.userTxBlockNumber || 0,
        status: "AWAITING_SGHS" as const,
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
              type: accountType as "BANK" | "MOBILE_MONEY",
              provider: r.toAccount.provider,
              accountNumber: r.toAccount.accountNumber,
              accountName: r.toAccount.accountName,
            }
          : {
              type: "BANK" as const,
              provider: "Unknown",
              accountNumber: "",
              accountName: "Unknown",
            },
      };
    });
  },
};

