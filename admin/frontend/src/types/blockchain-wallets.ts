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
  mintWallet: WalletStatus | null;
  burnWallet: WalletStatus | null;
}

export interface SetupWalletsRequest {
  chainId: string;
  mintWalletAddress: string;
  burnWalletAddress: string;
  mintAllowance: string; // In sGHS (2 decimals), e.g., "10000000" for 10M sGHS
}

export interface SetupWalletsResponse {
  success: boolean;
  message: string;
  chainId: string;
  mintWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
  };
  burnWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
  };
}

export interface VerifyWalletsRequest {
  chainId: string;
  mintWalletAddress: string;
  burnWalletAddress: string;
}

export interface VerifyWalletsResponse {
  chainId: string;
  contractAddress: string;
  masterMinter: string;
  mintWallet: WalletStatus;
  burnWallet: WalletStatus;
}

