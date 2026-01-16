// lib/api/blockchain-config.ts
import { apiClient } from "./client";

export interface BurnAddress {
  walletId: string;
  chainId: string;
  chainName: string;
  address: string;
  isActive: boolean;
  qrCode: string;
  instructions: string[];
}

export const blockchainConfigApi = {
  /**
   * Get burn wallet addresses for redeeming sGHS
   */
  async getBurnAddresses(): Promise<BurnAddress[]> {
    const response = await apiClient.get("/blockchain-config/burn-addresses");
    // API may return array directly
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data.addresses || response.data || [];
  },
};

