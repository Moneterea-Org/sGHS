export interface SmartContractAddress {
  id?: string;
  chainId: string;
  chainName: string;
  contractAddress: string;
  abi: Record<string, unknown> | unknown[];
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

export interface BlockchainSettings {
  smartContracts: SmartContractAddress[];
  tokens: TokenConfig[];
  chains: ChainConfig[];
  defaultChain: string; // chainId
}

export interface UpdateBlockchainSettingsDto {
  smartContracts?: SmartContractAddress[];
  tokens?: TokenConfig[];
  chains?: ChainConfig[];
  defaultChain?: string;
}

