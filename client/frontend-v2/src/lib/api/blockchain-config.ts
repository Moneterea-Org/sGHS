import { apiClient } from "./client";

export const blockchainConfigApi = {
  /**
   * Get active chains for wallets and redemption
   */
  async getActiveChains() {
    const response = await apiClient.get<{ chains: unknown[] }>("/blockchain-config/active-chains");
    return response.data;
  },
};
