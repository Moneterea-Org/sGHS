export interface WalletStatus {
  address: string;
  isMinter: boolean;
  allowance: string; // In sGHS (2 decimals)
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
  privateKey?: string; // Optional - for validation only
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
  chainId: string;
  contractAddress: string;
  masterMinter: string;
  burnWallet: WalletStatus;
}

