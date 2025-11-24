import api from "@/lib/axios";
import { 
  TransactionHistoryResponse, 
  TransactionHistoryWithFiatAccount,
  DepositsResponse,
  Deposit,
  TransactionWithFiatAccount
} from "@/types/transaction-history";

// Helper function to transform deposit to transaction format
function transformDepositToTransaction(deposit: Deposit): TransactionWithFiatAccount {
  return {
    id: deposit.id,
    type: "DEPOSIT",
    amount: deposit.amount.toString(),
    currency: deposit.currency,
    balanceAfter: "0", // Not provided in deposits response
    reference: deposit.reference,
    description: deposit.description,
    status: deposit.status,
    fiatAccount: {
      name: deposit.account.accountName,
      provider: deposit.account.provider,
      type: deposit.account.type,
    },
    createdAt: deposit.createdAt,
    completedAt: deposit.completedAt,
  };
}

// Map status from API to expected format (status is already in correct format, but keep for safety)
function mapStatus(status: string): "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" {
  if (status === "POSTED") return "COMPLETED";
  if (status === "PENDING") return "PENDING";
  if (status === "FAILED") return "FAILED";
  if (status === "CANCELLED") return "CANCELLED";
  if (status === "COMPLETED") return "COMPLETED";
  return "COMPLETED"; // Default to completed for unknown statuses
}

export const transactionHistoryService = {
  // Get transaction history from new endpoint
  getTransactionHistory: async (
    limit?: number,
    offset?: number
  ): Promise<TransactionHistoryWithFiatAccount> => {
    const params = new URLSearchParams();
    if (limit) params.append("limit", limit.toString());
    if (offset) params.append("offset", offset.toString());
    
    const { data } = await api.get(
      `/transactions/fiat/all${params.toString() ? `?${params.toString()}` : ""}`
    );
    
    // Transform API response to expected format
    const transactions: TransactionWithFiatAccount[] = (data.transactions || []).map((tx: any) => ({
      id: tx.id,
      type: tx.type as "DEPOSIT" | "WITHDRAWAL",
      amount: typeof tx.amount === "number" ? tx.amount.toString() : tx.amount,
      currency: tx.currency,
      balanceAfter: "0", // Not provided in new API response
      reference: tx.reference || tx.id,
      description: tx.description || "",
      status: mapStatus(tx.status),
      fiatAccount: {
        name: tx.metadata?.fiatAccount?.accountName || "",
        provider: tx.metadata?.fiatAccount?.provider || "",
        type: tx.metadata?.fiatAccount?.type || (tx.metadata?.paymentMethod === "BANK_TRANSFER" ? "BANK" : "MOMO"),
      },
      createdAt: tx.createdAt,
      completedAt: null, // Not provided in new API response
    }));

    const total = data.total || 0;
    const responseLimit = data.limit || limit || 50;
    const responseOffset = data.offset || offset || 0;
    const hasMore = responseOffset + responseLimit < total;

    return {
      transactions,
      pagination: {
        total,
        limit: responseLimit,
        offset: responseOffset,
        hasMore,
      },
    };
  },
};

