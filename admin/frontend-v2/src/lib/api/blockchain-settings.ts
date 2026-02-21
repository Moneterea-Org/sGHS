import { apiClient } from "./client";

export interface SmartContractAddress {
  id?: string;
  chainId: string;
  chainName: string;
  contractAddress: string;
  abi: unknown[] | Record<string, unknown>;
  isTestnet: boolean;
  isActive: boolean;
}

export interface TokenConfig {
  id?: string;
  symbol: string;
  name: string;
  decimals: number;
  type: "stablecoin" | "native" | "other";
  isActive: boolean;
}

export interface ChainConfig {
  id?: string;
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
  blockExplorerApi?: string;
  isTestnet: boolean;
  isActive: boolean;
  gasPrice?: {
    min: string;
    max: string;
  };
}

export interface BlockchainSettingsResponse {
  smartContracts: SmartContractAddress[];
  tokens: TokenConfig[];
  chains: ChainConfig[];
  defaultChain: string;
}

export interface UpdateBlockchainSettingsRequest {
  smartContracts?: SmartContractAddress[];
  tokens?: TokenConfig[];
  chains?: ChainConfig[];
  defaultChain?: string;
}

export const blockchainSettingsApi = {
  async get(): Promise<BlockchainSettingsResponse> {
    const response = await apiClient.get<BlockchainSettingsResponse>("/settings/blockchain");
    return response.data;
  },

  async update(data: UpdateBlockchainSettingsRequest): Promise<BlockchainSettingsResponse> {
    const response = await apiClient.put<BlockchainSettingsResponse>("/settings/blockchain", data);
    return response.data;
  },
};

