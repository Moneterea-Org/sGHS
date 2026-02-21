import { apiClient } from "./client";

export interface WalletStatus {
  address: string;
  isMinter: boolean;
  allowance: string;
  canMint: boolean;
  canBurn: boolean;
}

export interface ChainWalletStatus {
  chainId: string;
  chainName: string;
  isTestnet: boolean;
  contractAddress: string | null;
  masterMinter: string | null;
  burnWallet: WalletStatus | null;
}

export interface SetupWalletsRequest {
  chainId: string;
  burnWalletAddress: string;
  privateKey?: string;
}

export interface SetupWalletsResponse {
  success: boolean;
  message: string;
  chainId: string;
  burnWallet: {
    id: string;
    address: string;
    isMinter: boolean;
    allowance: string;
    isActive: boolean;
  };
}

export interface VerifyWalletsRequest {
  chainId: string;
  burnWalletAddress: string;
}

export interface VerifyWalletsResponse {
  success: boolean;
  message: string;
  burnWallet: WalletStatus;
}

export const walletSetupApi = {
  async getAllChainsWalletStatus(): Promise<ChainWalletStatus[]> {
    const response = await apiClient.get<ChainWalletStatus[]>("/staff/blockchain-config/wallets/status");
    return response.data;
  },

  async getChainWalletStatus(chainId: string): Promise<ChainWalletStatus> {
    const response = await apiClient.get<ChainWalletStatus>(`/staff/blockchain-config/wallets/status/${chainId}`);
    return response.data;
  },

  async setupWallets(data: SetupWalletsRequest): Promise<SetupWalletsResponse> {
    const response = await apiClient.post<SetupWalletsResponse>("/staff/blockchain-config/wallets/setup", data);
    return response.data;
  },

  async verifyWallets(data: VerifyWalletsRequest): Promise<VerifyWalletsResponse> {
    const response = await apiClient.post<VerifyWalletsResponse>("/staff/blockchain-config/wallets/verify", data);
    return response.data;
  },
};

