// lib/api/wallets.ts
import { apiClient } from "./client";

export interface Wallet {
  id: string;
  userId?: string;
  address: string;
  preferredChainId: string;
  blockchain?: string;
  isVerified: boolean;
  isActive: boolean;
  isDefault: boolean;
  isFrozen?: boolean;
  label?: string;
  description?: string | null;
  verificationToken?: string;
  verifiedAt?: string;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface Chain {
  chainId: string;
  chainIdHex?: string;
  name: string;
  shortName?: string;
  isActive: boolean;
  isTestnet?: boolean;
  rpcUrl?: string;
  rpcUrls?: string[];
  explorerUrl?: string;
  blockExplorer?: string;
  blockExplorerApi?: string;
  nativeCurrency?: {
    name: string;
    symbol: string;
    decimals: number;
  };
  gasPrice?: {
    min: string;
    max: string;
  };
}

export interface LinkWalletRequest {
  address: string;
  preferredChainId: string;
  label: string;
}

export interface LinkWalletResponse {
  id: string;
  address: string;
  preferredChainId: string;
  isVerified: boolean;
  verificationToken: string;
  label: string;
  message: string;
  nextStep: string;
}

export interface VerifyWalletRequest {
  verificationToken: string;
}

export interface VerifyWalletResponse {
  success: boolean;
  message: string;
  walletId: string;
  address: string;
  isVerified: boolean;
  verifiedAt: string;
}

export interface SetDefaultWalletResponse {
  success: boolean;
  message: string;
  walletId: string;
  address: string;
  isDefault: boolean;
}

export interface SetPreferredChainRequest {
  chainId: string;
}

export interface SetPreferredChainResponse {
  success: boolean;
  message: string;
  walletId: string;
  preferredChainId: string;
  chainName: string;
}

export interface DeleteWalletResponse {
  success: boolean;
  message: string;
  walletId: string;
}

export interface ActiveChainsResponse {
  chains: Chain[];
  total: number;
}

export const walletsApi = {
  /**
   * Get all wallets for the authenticated user
   */
  async getAll(): Promise<Wallet[]> {
    const response = await apiClient.get("/wallet");
    // API may return array directly or object with wallets property
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data.wallets || [];
  },

  /**
   * Get a single wallet by ID
   */
  async getById(id: string): Promise<Wallet> {
    const response = await apiClient.get(`/wallet/${id}`);
    return response.data;
  },

  /**
   * Link a new wallet
   */
  async link(data: LinkWalletRequest): Promise<LinkWalletResponse> {
    const response = await apiClient.post("/wallet/link", data);
    return response.data;
  },

  /**
   * Verify wallet ownership
   */
  async verify(id: string, data: VerifyWalletRequest): Promise<VerifyWalletResponse> {
    const response = await apiClient.post(`/wallet/verify/${id}`, data);
    return response.data;
  },

  /**
   * Resend verification code for wallet
   */
  async resendVerification(walletId: string): Promise<{ message: string }> {
    const response = await apiClient.post(`/wallet/${walletId}/resend-verification`);
    return response.data;
  },

  /**
   * Set wallet as default
   */
  async setDefault(id: string): Promise<SetDefaultWalletResponse> {
    const response = await apiClient.patch(`/wallet/${id}/default`);
    return response.data;
  },

  /**
   * Set preferred chain for wallet
   */
  async setPreferredChain(id: string, data: SetPreferredChainRequest): Promise<SetPreferredChainResponse> {
    const response = await apiClient.patch(`/wallet/${id}/primary-chain`, data);
    return response.data;
  },

  /**
   * Delete a wallet
   */
  async delete(id: string): Promise<DeleteWalletResponse> {
    const response = await apiClient.delete(`/wallet/${id}`);
    return response.data;
  },

  /**
   * Get active chains
   */
  async getActiveChains(): Promise<ActiveChainsResponse> {
    const response = await apiClient.get("/blockchain-config/active-chains");
    // API returns { chains: [...] } object
    if (Array.isArray(response.data)) {
      return {
        chains: response.data,
        total: response.data.length,
      };
    }
    return {
      chains: response.data.chains || [],
      total: response.data.chains?.length || 0,
    };
  },
};

