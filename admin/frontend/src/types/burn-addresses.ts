export interface BurnAddress {
  walletId: string; // Wallet ID from backend
  chainId: string;
  chainName: string;
  address: string;
  isActive?: boolean; // Optional, may not be in public endpoint
  qrCode?: string; // Optional QR code for the address
}

export interface BurnAddressesResponse {
  burnAddresses: BurnAddress[];
  instructions: string;
}

export interface BurnWallet {
  id: string;
  chainId: string;
  address: string;
  isActive: boolean;
  createdAt: string;
}

export interface AddBurnWalletRequest {
  chainId: string;
  address: string;
  privateKey?: string; // Optional - only for validation. Actual key must be in env vars
}

export interface AddBurnWalletResponse {
  success: boolean;
  message: string;
  wallet: BurnWallet;
}

export interface DeactivateBurnWalletResponse {
  success: boolean;
  message: string;
  walletId: string;
  isActive: boolean;
}

export interface BurnWalletBalance {
  walletId: string;
  chainId: string;
  address: string;
  balance: string;
  currency: string;
  nativeBalance: string;
  nativeCurrency: string;
  totalReceived: string;
  totalBurned: string;
  lastSyncedAt: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export interface ActiveChain {
  chainId: string;
  chainName: string;
  isTestnet: boolean;
}

