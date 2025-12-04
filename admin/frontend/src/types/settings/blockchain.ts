export interface SmartContractAddress {
  chainId: string;
  chainName: string;
  contractAddress: string;
  isTestnet: boolean;
  isActive: boolean;
}

export interface TokenConfig {
  symbol: string;
  name: string;
  decimals: number;
  type: "stablecoin" | "native" | "other";
  isActive: boolean;
}

export interface ChainConfig {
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
  smartContracts?: Partial<SmartContractAddress>[];
  tokens?: Partial<TokenConfig>[];
  chains?: Partial<ChainConfig>[];
  defaultChain?: string;
}

