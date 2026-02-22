// ==========================================
// TYPE DEFINITIONS
// ==========================================

/**
 * Audit information for tracking requests
 */
interface AuditInfo {
  ipAddress: string;
  userAgent: string;
}

/**
 * Mint request validation result
 */
interface MintValidationResult {
  amount: number;
  user: {
    id: string;
    email: string;
    status: string;
    kycStatus: string;
    kycTier: string;
    blacklisted: boolean;
    type: string;
  };
  wallet: {
    id: string;
    address: string;
    preferredChainId: string;
  };
  chainConfig: {
    chainId: string;
    name: string;
  };
  sghsConfig: {
    contractAddress: string;
  };
  userLimits: {
    singleMintLimit: number;
    dailyMintLimit: number;
    monthlyMintLimit: number;
    dailyMintRemaining: number;
    monthlyMintRemaining: number;
  };
}

interface MintResult {
  transactionHash: string;
  blockNumber: number;
  blockHash: string;
  gasUsed: bigint;
  gasPrice: bigint;
  gasFee: string;
  status: 'success' | 'failed';
  amount: string;
  recipient: string;
  minterAllowanceUsed: string;
  remainingAllowance: string;
}

interface MinterInfo {
  address: string;
  isMinter: boolean;
  currentAllowance: string;
  isPaused: boolean;
  isBlacklisted: boolean;
}

export type { AuditInfo, MintValidationResult, MintResult, MinterInfo };
