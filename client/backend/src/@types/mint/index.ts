// ==========================================
// TYPE DEFINITIONS
// ==========================================

import { PaymentMethod } from '@prisma/client';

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
  paymentAccount: {
    id: string;
    provider: string;
    type: string;
  };
  fiatAccount: {
    id: string;
    accountName: string;
    accountNumber: string;
  };
  paymentMethod: PaymentMethod;
  referenceNumber: string;
}

/**
 * Reserved funds for mint operation
 */
interface ReservedFunds {
  tokenTransaction: {
    id: string;
    reference: string;
  };
}

export type { AuditInfo, MintValidationResult, ReservedFunds };
