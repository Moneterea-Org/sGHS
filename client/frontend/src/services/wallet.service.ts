import api from "@/lib/axios";

// Chain types
export interface Chain {
  chainId: string;
  chainIdHex: string;
  name: string;
  shortName: string;
  rpcUrl: string;
  rpcUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  blockExplorer: string;
  blockExplorerApi: string;
  isTestnet: boolean;
  isActive: boolean;
  gasPrice: {
    min: string;
    max: string;
  };
}

export interface ActiveChainsResponse {
  chains: Chain[];
  total: number;
}

// Wallet types
export interface Wallet {
  id: string;
  userId?: string;
  address: string;
  preferredChainId: string;
  isVerified: boolean;
  isActive: boolean;
  isDefault: boolean;
  label: string;
  description?: string | null;
  verificationToken?: string;
  verifiedAt?: string;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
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

export interface WalletsResponse {
  wallets: Wallet[];
  total: number;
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

export const walletService = {
  // Get active chains
  getActiveChains: async (): Promise<ActiveChainsResponse> => {
    const { data } = await api.get("/blockchain-config/active-chains");
    // API returns { chains: [...] } object
    if (Array.isArray(data)) {
      // Fallback: if it's an array, wrap it in expected format
      return {
        chains: data,
        total: data.length,
      };
    }
    // Return the object with chains array and add total count
    return {
      chains: data.chains || [],
      total: data.chains?.length || 0,
    };
  },

  // Get all user wallets
  // Note: API may return array directly or object with wallets property
  getWallets: async (): Promise<WalletsResponse> => {
    const { data } = await api.get("/wallet");
    // If response is an array directly, wrap it in expected format
    if (Array.isArray(data)) {
      return {
        wallets: data,
        total: data.length,
      };
    }
    // If it's already in the expected format, return as-is
    return data;
  },

  // Get wallet by ID
  getWalletById: async (walletId: string): Promise<Wallet> => {
    const { data } = await api.get(`/wallet/${walletId}`);
    return data;
  },

  // Link a new wallet
  linkWallet: async (request: LinkWalletRequest): Promise<LinkWalletResponse> => {
    const { data } = await api.post("/wallet/link", request);
    return data;
  },

  // Verify wallet ownership
  verifyWallet: async (walletId: string, request: VerifyWalletRequest): Promise<VerifyWalletResponse> => {
    console.log("Verifying wallet - walletId:", walletId);
    console.log("Verifying wallet - request:", request);
    const response = await api.post(`/wallet/verify/${walletId}`, request);
    console.log("Verify wallet API response:", response);
    console.log("Verify wallet API response status:", response.status);
    console.log("Verify wallet API response data:", response.data);
    return response.data;
  },

  // Set default wallet
  setDefaultWallet: async (walletId: string): Promise<SetDefaultWalletResponse> => {
    const { data } = await api.patch(`/wallet/${walletId}/default`);
    return data;
  },

  // Set preferred chain
  setPreferredChain: async (walletId: string, request: SetPreferredChainRequest): Promise<SetPreferredChainResponse> => {
    const { data } = await api.patch(`/wallet/${walletId}/primary-chain`, request);
    return data;
  },

  // Delete wallet
  deleteWallet: async (walletId: string): Promise<DeleteWalletResponse> => {
    const { data } = await api.delete(`/wallet/${walletId}`);
    return data;
  },

  // Resend verification code
  resendVerificationCode: async (walletId: string): Promise<{ message: string }> => {
    const { data } = await api.post(`/wallet/${walletId}/resend-verification`);
    return data;
  },
};

