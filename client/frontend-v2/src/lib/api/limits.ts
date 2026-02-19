// lib/api/limits.ts
import { apiClient } from "./client";

export interface PerChainRedemptionLimit {
  chainId: string;
  chainName: string;
  minted: number;
  redeemed: number;
  available: number;
  dailyLimit: number;
  dailyRemaining: number;
}

export interface UserLimits {
  singleMintLimit: number;
  dailyMintLimit: number;
  monthlyMintLimit: number;
  minimumSingleMint: number;
  singleRedemptionLimit: number;
  dailyRedemptionLimit: number;
  monthlyRedemptionLimit: number;
  minimumSingleRedemption: number;
  minimumDeposit: number;
  dailyMintUsed: number;
  monthlyMintUsed: number;
  dailyRedemptionUsed: number;
  monthlyRedemptionUsed: number;
  dailyMintRemaining: number;
  monthlyMintRemaining: number;
  dailyRedemptionRemaining: number;
  monthlyRedemptionRemaining: number;
  // Per-chain redemption limits
  perChainRedemptionLimits?: PerChainRedemptionLimit[];
}

export const limitsApi = {
  /**
   * Get user's current limits
   */
  async getUserLimits(): Promise<UserLimits> {
    const response = await apiClient.get<UserLimits>("/limits");
    return response.data;
  },

  /**
   * Get per-chain redemption limits
   */
  async getPerChainRedemptionLimits(): Promise<PerChainRedemptionLimit[]> {
    const response = await apiClient.get<PerChainRedemptionLimit[]>("/limits/per-chain-redemption");
    return response.data;
  },
};
