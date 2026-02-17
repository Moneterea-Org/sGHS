import api from "@/lib/axios";
import { PendingRedemption } from "@/types/pending-redemptions";

// API response type from backend
interface ApiRedemptionRaw {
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
}

interface ApiRedemptionResponse {
  redemptions: ApiRedemptionRaw[];
  total: number;
  limit: number;
  offset: number;
}

// Map API response to PendingRedemption format
function mapApiRedemptionToPendingRedemption(r: ApiRedemptionRaw): PendingRedemption {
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
}

export const initiatedRedemptionsService = {
  // Get all initiated redemptions (AWAITING_SGHS status)
  getAllInitiated: async (limit?: number, offset?: number): Promise<PendingRedemption[]> => {
    const params = new URLSearchParams();
    if (limit !== undefined) params.append("limit", limit.toString());
    if (offset !== undefined) params.append("offset", offset.toString());
    
    const queryString = params.toString();
    const url = `/staff/redemptions/initiated${queryString ? `?${queryString}` : ""}`;
    
    const { data } = await api.get<ApiRedemptionResponse>(url);
    
    // Map API response to frontend format
    if (!Array.isArray(data.redemptions)) {
      return [];
    }
    
    return data.redemptions.map(mapApiRedemptionToPendingRedemption);
  },
};

