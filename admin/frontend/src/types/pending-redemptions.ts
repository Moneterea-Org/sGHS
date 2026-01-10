export type RedemptionStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" | "AWAITING_SGHS";

export type RedeemMethod = "BANK_TRANSFER" | "MOBILE_MONEY";

export interface RedemptionUser {
  email: string;
  firstName: string;
  lastName: string;
}

export interface RedemptionWallet {
  address: string;
}

export interface RedemptionFiatAccount {
  type: "BANK" | "MOBILE_MONEY";
  provider: string;
  accountNumber: string;
  accountName: string;
}

export interface PendingRedemption {
  id: string;
  userId: string;
  walletId: string;
  fiatAccountId: string;
  cryptoAmount: string;
  fiatAmount: string;
  fiatCurrency: string;
  exchangeRate: string;
  processingFee: string;
  totalFee: string;
  redeemMethod: RedeemMethod;
  chainId: string;
  userTxHash: string;
  userTxBlockNumber: number;
  status: RedemptionStatus;
  receivedAt: string;
  description: string;
  createdAt: string;
  user: RedemptionUser;
  wallet?: RedemptionWallet; // Optional for backward compatibility
  fromWallet?: RedemptionWallet; // Backend returns this field
  fiatAccount: RedemptionFiatAccount;
}

export interface ConfirmRedemptionDto {
  confirmed: boolean;
  notes?: string;
}

export interface RejectRedemptionDto {
  reason: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export interface ConfirmRedemptionResponse {
  success: boolean;
  message: string;
  redeemId: string;
  burnTxHash: string;
  blockExplorer: string;
  nextStep: string;
  payoutDetails: {
    amount: number;
    currency: string;
    account: {
      provider: string;
      accountNumber: string;
      accountName: string;
    };
  };
}

export interface CheckTransactionResponse {
  found: boolean;
  matches?: boolean;
  txHash?: string;
  blockNumber?: number;
  details?: {
    from: string;
    to: string;
    amount: number;
    expectedAmount: number;
    amountDiff: number;
  };
  error?: string;
}

