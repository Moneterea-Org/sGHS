import api from "@/lib/axios";
import { PendingDeposit, ApproveDepositDto, RejectDepositDto } from "@/types/pending-deposits";

// API response type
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
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

// Map API response to PendingDeposit
function mapApiDepositToPendingDeposit(apiDeposit: ApiDepositResponse["deposits"][0]): PendingDeposit {
  // Split user name into firstName and lastName
  const nameParts = apiDeposit.user.name.split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  // Map payment method
  const paymentMethod = apiDeposit.paymentMethod === "BANK_TRANSFER" ? "BANK" : 
                       apiDeposit.paymentMethod === "MOBILE_MONEY" ? "MOBILE_MONEY" : 
                       null;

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
    description: `Deposit via ${paymentMethod === "BANK" ? "Bank Transfer" : "Mobile Money"}`,
    status: apiDeposit.status as "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED",
    metadata: {
      userId: apiDeposit.user.id,
      fiatAmount: apiDeposit.amount,
      initiatedAt: apiDeposit.metadata.submittedAt || apiDeposit.createdAt,
      fiatAccountId: apiDeposit.metadata.userFiatAccountId || "",
      paymentMethod: paymentMethod || "BANK",
      paymentAccountId: apiDeposit.metadata.paymentAccountId || "",
      userReferenceNumber: apiDeposit.metadata.userProvidedReference || null,
      paymentAccountNumber: apiDeposit.metadata.paymentAccountNumber || "",
      paymentAccountProvider: apiDeposit.metadata.paymentProvider || apiDeposit.fiatAccount.provider,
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

export const pendingDepositsService = {
  // Get all pending deposits
  getAll: async (): Promise<PendingDeposit[]> => {
    const { data } = await api.get<ApiDepositResponse>("/fiat-transactions/deposits/pending");
    console.log("Pending deposits API response:", data);
    
    // Extract deposits array and map to expected format
    const deposits = data.deposits || [];
    const mappedDeposits = deposits.map(mapApiDepositToPendingDeposit);
    
    console.log("Mapped pending deposits:", mappedDeposits);
    return mappedDeposits;
  },

  // Get single pending deposit
  getById: async (id: string): Promise<PendingDeposit> => {
    const { data } = await api.get(`/fiat-transactions/deposits/pending/${id}`);
    return data;
  },

  // Approve (confirm) a pending deposit
  approve: async (id: string, dto?: ApproveDepositDto): Promise<PendingDeposit> => {
    const { data } = await api.post(`/fiat-transactions/deposit/${id}/confirm`, dto || {});
    return data;
  },

  // Reject a pending deposit
  reject: async (id: string, dto: RejectDepositDto): Promise<PendingDeposit> => {
    const { data } = await api.post(`/fiat-transactions/deposit/${id}/reject`, dto);
    return data;
  },
};

