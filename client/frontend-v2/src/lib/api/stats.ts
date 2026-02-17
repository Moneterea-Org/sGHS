// lib/api/stats.ts
import { apiClient } from "./client";

export interface FiatStats {
  currentBalance: number;
  pendingBalance: number;
  lifetimeDeposits: number;
  lifetimeConverted: number;
  currency: string;
}

export interface TokenStats {
  currentBalance: number;
  lifetimeMinted: number;
  lifetimeBurned: number;
  currency: string;
}

export interface DepositsStats {
  count: number;
  total: number;
  currency: string;
}

export interface MintsStats {
  count: number;
  total: number;
  currency: string;
}

export interface RedemptionsStats {
  count: number;
  totalTokens: number;
  totalFiat: number;
  totalFees: number;
  tokenCurrency: string;
  fiatCurrency: string;
}

export interface SummaryStats {
  totalTransactions: number;
  netFiatFlow: number;
  netTokenFlow: number;
}

export interface TransactionStatsResponse {
  fiat: FiatStats;
  token: TokenStats;
  deposits: DepositsStats;
  mints: MintsStats;
  redemptions: RedemptionsStats;
  summary: SummaryStats;
}

export const statsApi = {
  /**
   * Get user transaction statistics
   */
  async getStats(): Promise<TransactionStatsResponse> {
    const response = await apiClient.get<TransactionStatsResponse>("/transactions/fiat/stats");
    return response.data;
  },
};

