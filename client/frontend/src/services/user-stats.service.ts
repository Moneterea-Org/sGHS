import api from "@/lib/axios";
import { UserStats } from "@/types/user-stats";

// API response type
export interface ApiStatsResponse {
  fiat: {
    currentBalance: number;
    pendingBalance: number;
    lifetimeDeposits: number;
    lifetimeConverted: number;
    currency: string;
  };
  token: {
    currentBalance: number;
    lifetimeMinted: number;
    lifetimeBurned: number;
    currency: string;
  };
  deposits: {
    count: number;
    total: number;
    currency: string;
  };
  mints: {
    count: number;
    total: number;
    currency: string;
  };
  redemptions: {
    count: number;
    totalTokens: number;
    totalFiat: number;
    totalFees: number;
    tokenCurrency: string;
    fiatCurrency: string;
  };
  summary: {
    totalTransactions: number;
    netFiatFlow: number;
    netTokenFlow: number;
  };
}

// Map API response to UserStats format
function mapApiStatsToUserStats(apiStats: ApiStatsResponse): UserStats {
  return {
    deposits: {
      total: apiStats.deposits.total.toString(),
      count: apiStats.deposits.count,
    },
    withdrawals: {
      // Redemptions represent withdrawals/conversions
      total: apiStats.redemptions.totalFiat.toString(),
      count: apiStats.redemptions.count,
    },
    refunds: {
      // Not provided in new API, default to 0
      total: "0",
      count: 0,
    },
    fees: {
      // Fees from redemptions
      total: apiStats.redemptions.totalFees.toString(),
      count: apiStats.redemptions.count > 0 ? 1 : 0,
    },
  };
}

export const userStatsService = {
  // Get user stats from new endpoint (mapped to UserStats format)
  getUserStats: async (): Promise<UserStats> => {
    const { data } = await api.get<ApiStatsResponse>("/transactions/fiat/stats");
    return mapApiStatsToUserStats(data);
  },
  
  // Get full stats response (includes token.currentBalance)
  getFullStats: async (): Promise<ApiStatsResponse> => {
    const { data } = await api.get<ApiStatsResponse>("/transactions/fiat/stats");
    return data;
  },
};

