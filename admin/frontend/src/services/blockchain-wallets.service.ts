import api from "@/lib/axios";
import {
  ChainWalletStatus,
  SetupWalletsRequest,
  SetupWalletsResponse,
  VerifyWalletsRequest,
  VerifyWalletsResponse,
} from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";

export const blockchainWalletsService = {
  /**
   * Get wallet status for all chains
   */
  getAllChainsWalletStatus: async (): Promise<ChainWalletStatus[]> => {
    const { data } = await api.get<ChainWalletStatus[]>(
      "/staff/blockchain-config/wallets/status"
    );
    return data;
  },

  /**
   * Get wallet status for a specific chain
   */
  getChainWalletStatus: async (chainId: string): Promise<ChainWalletStatus> => {
    const { data } = await api.get<ChainWalletStatus>(
      `/staff/blockchain-config/wallets/status/${chainId}`
    );
    return data;
  },

  /**
   * Setup mint and burn wallets for a chain
   */
  setupWallets: async (
    request: SetupWalletsRequest
  ): Promise<SetupWalletsResponse> => {
    console.log("Setup wallets request:", request);

    const { data } = await api.post<SetupWalletsResponse>(
      "/staff/blockchain-config/wallets/setup",
      request
    );

    console.log("Setup wallets response:", data);
    return data;
  },

  /**
   * Verify wallet configuration for a chain
   */
  verifyWallets: async (
    request: VerifyWalletsRequest
  ): Promise<VerifyWalletsResponse> => {
    const { data } = await api.post<VerifyWalletsResponse>(
      "/staff/blockchain-config/wallets/verify",
      request
    );
    return data;
  },

  /**
   * Get active chains
   */
  getActiveChains: async (): Promise<ActiveChain[]> => {
    const { data } = await api.get<ActiveChain[]>(
      "/staff/blockchain-config/active-chains"
    );
    return data;
  },
};

