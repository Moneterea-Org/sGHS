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
  // Map account type from API format to expected format
  const accountType = deposit.account.type === "MOMO" ? "MOBILE_MONEY" : deposit.account.type;
  
  return {
    id: deposit.id,
    type: "DEPOSIT",
    amount: typeof deposit.amount === "number" ? deposit.amount.toString() : deposit.amount,
    currency: deposit.currency,
    balanceAfter: "0", // Not provided in deposits response
    reference: deposit.reference,
    description: deposit.description,
    status: mapStatus(deposit.status),
    fiatAccount: {
      name: deposit.account.accountName,
      provider: deposit.account.provider,
      type: accountType as "BANK" | "MOBILE_MONEY",
    },
    createdAt: deposit.createdAt,
    completedAt: deposit.completedAt,
  };
}

// Map status from API to expected format (normalize to uppercase for consistency)
function mapStatus(status: string): "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" {
  const normalizedStatus = status?.toUpperCase() || "";
  if (normalizedStatus === "POSTED") return "COMPLETED";
  if (normalizedStatus === "PENDING") return "PENDING";
  if (normalizedStatus === "FAILED") return "FAILED";
  if (normalizedStatus === "CANCELLED") return "CANCELLED";
  if (normalizedStatus === "COMPLETED") return "COMPLETED";
  return "COMPLETED"; // Default to completed for unknown statuses
}

export const transactionHistoryService = {
  // Get deposit transactions from deposits endpoint
  // Note: This endpoint doesn't support pagination (limit/offset), it returns all deposits
  getTransactionHistory: async (
    limit?: number,
    offset?: number
  ): Promise<TransactionHistoryWithFiatAccount> => {
    // The /deposits endpoint only accepts 'status' query parameter, not limit/offset
    // We'll get all deposits and handle pagination client-side if needed
    const { data } = await api.get(`/transactions/fiat/deposits`);
    
    // Transform deposits response to expected format
    const allTransactions: TransactionWithFiatAccount[] = (data.deposits || []).map((deposit: Deposit) => 
      transformDepositToTransaction(deposit)
    );

    const total = data.total || allTransactions.length;
    const responseLimit = limit || 50;
    const responseOffset = offset || 0;
    
    // Apply client-side pagination since backend doesn't support it
    const paginatedTransactions = allTransactions.slice(
      responseOffset,
      responseOffset + responseLimit
    );
    
    const hasMore = responseOffset + responseLimit < total;

    return {
      transactions: paginatedTransactions,
      pagination: {
        total,
        limit: responseLimit,
        offset: responseOffset,
        hasMore,
      },
    };
  },

  // Get mint transactions from mints endpoint
  // This endpoint supports pagination (limit/offset)
  getMintsHistory: async (
    limit?: number,
    offset?: number
  ): Promise<TransactionHistoryResponse> => {
    const params = new URLSearchParams();
    if (limit) params.append("limit", limit.toString());
    if (offset) params.append("offset", offset.toString());
    
    const { data } = await api.get(
      `/transactions/token/mints${params.toString() ? `?${params.toString()}` : ""}`
    );
    
    // Transform mints response to expected format
    const transactions = (data.transactions || []).map((mint: any) => {
      // Extract balance from metadata if available
      const balanceAfter = mint.metadata?.balanceAfter?.toString() || "0";
      
      return {
        id: mint.id,
        type: "DEPOSIT" as const, // MINT is treated as a deposit/inbound transaction
        amount: typeof mint.amount === "number" ? mint.amount.toString() : mint.amount,
        currency: mint.currency || "sGHS",
        balanceAfter,
        reference: mint.reference || "",
        description: mint.description || "",
        status: mint.status === "COMPLETED" ? "COMPLETED" : 
                mint.status === "PENDING" ? "PENDING" :
                mint.status === "FAILED" ? "FAILED" :
                mint.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
        createdAt: mint.createdAt || mint.initiatedAt,
        completedAt: mint.confirmedAt || mint.completedAt,
      };
    });

    const pagination = data.pagination || {
      total: transactions.length,
      limit: limit || 50,
      offset: offset || 0,
      hasMore: false,
    };

    return {
      transactions,
      pagination,
    };
  },

  // Get redemption transactions from redemptions endpoint
  // Note: This endpoint doesn't support pagination (limit/offset), it returns all redemptions
  getRedemptionHistory: async (
    limit?: number,
    offset?: number
  ): Promise<TransactionHistoryResponse> => {
    // The /redemptions endpoint only accepts 'status' query parameter, not limit/offset
    // We'll get all redemptions and handle pagination client-side if needed
    const { data } = await api.get(`/transactions/redeem/redemptions`);
    
    // Transform redemptions response to expected format
    const allTransactions = (data.redemptions || []).map((redemption: any) => {
      // Map account type from API format (MOMO) to frontend format (MOBILE_MONEY)
      const accountType = redemption.fiatAccount?.type === "MOMO" 
        ? "MOBILE_MONEY" 
        : redemption.fiatAccount?.type || "BANK";
      
      return {
        id: redemption.id,
        type: "WITHDRAWAL" as const, // Redemption is treated as a withdrawal/outbound transaction
        amount: typeof redemption.cryptoAmount === "number" 
          ? redemption.cryptoAmount.toString() 
          : redemption.cryptoAmount,
        currency: "sGHS", // Redemptions are always in sGHS
        balanceAfter: "0", // Not provided in redemptions response
        reference: redemption.payoutReference || redemption.id,
        description: redemption.description || `Redemption: ${redemption.cryptoAmount} sGHS`,
        status: redemption.status === "COMPLETED" ? "COMPLETED" : 
                redemption.status === "PENDING" ? "PENDING" :
                redemption.status === "FAILED" ? "FAILED" :
                redemption.status === "CANCELLED" ? "CANCELLED" : "COMPLETED",
        fiatAccount: redemption.fiatAccount ? {
          name: redemption.fiatAccount.accountName,
          provider: redemption.fiatAccount.provider,
          type: accountType as "BANK" | "MOBILE_MONEY",
        } : undefined,
        createdAt: redemption.createdAt || redemption.receivedAt,
        completedAt: redemption.completedAt || redemption.burnedAt,
      };
    });

    const total = data.total || allTransactions.length;
    const responseLimit = limit || 50;
    const responseOffset = offset || 0;
    
    // Apply client-side pagination since backend doesn't support it
    const paginatedTransactions = allTransactions.slice(
      responseOffset,
      responseOffset + responseLimit
    );
    
    const hasMore = responseOffset + responseLimit < total;

    return {
      transactions: paginatedTransactions,
      pagination: {
        total,
        limit: responseLimit,
        offset: responseOffset,
        hasMore,
      },
    };
  },
};

