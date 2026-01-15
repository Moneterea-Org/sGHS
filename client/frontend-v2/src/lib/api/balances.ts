// lib/api/balances.ts
import { apiClient } from "./client";

export interface FiatBalance {
  available: number;
  pending: number;
  currency: string;
}

export interface TokenBalancePerChain {
  chainId: string;
  chainName: string;
  balance: number;
  platformTracked: {
    minted: number;
    burned: number;
    net: number;
  };
  externalActivity: {
    detected: boolean;
    difference: number;
    explanation: string;
  };
  lastSynced: string | null;
}

export interface TokenBalance {
  balance: number;
  perChain: TokenBalancePerChain[];
  platformTracked: {
    minted: number;
    burned: number;
    net: number;
  };
  externalActivity: {
    detected: boolean;
    difference: number;
    explanation: string;
  };
  currency: string;
  lastSynced: string | null;
}

export interface BalancesResponse {
  fiat: FiatBalance;
  token: TokenBalance;
}

export const balancesApi = {
  /**
   * Get user balances (fiat and token)
   */
  async getBalances(): Promise<BalancesResponse> {
    const response = await apiClient.get<BalancesResponse>("/users/balances");
    return response.data;
  },
};

