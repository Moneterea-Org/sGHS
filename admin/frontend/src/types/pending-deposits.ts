export type DepositStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";

export type DepositType = "DEPOSIT";

export type PaymentMethod = "BANK" | "MOBILE_MONEY";

export interface DepositMetadata {
  userId: string;
  fiatAmount: number;
  initiatedAt: string;
  fiatAccountId: string;
  paymentMethod: PaymentMethod;
  paymentAccountId: string;
  userReferenceNumber: string | null;
  paymentAccountNumber: string;
  paymentAccountProvider: string;
}

export interface DepositUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface DepositFiatAccount {
  accountName: string;
  accountNumber: string;
}

export interface PendingDeposit {
  id: string;
  fiatAccountId: string;
  userId: string;
  type: DepositType;
  amount: string;
  currency: string;
  paymentMethod: PaymentMethod | null;
  balanceBefore: string;
  balanceAfter: string;
  reference: string;
  description: string;
  status: DepositStatus;
  metadata: DepositMetadata;
  createdAt: string;
  completedAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  businessProfileId: string | null;
  user: DepositUser;
  fiatAccount: DepositFiatAccount;
}

export interface ApproveDepositDto {
  actualAmount?: number;
  notes?: string;
}

export interface RejectDepositDto {
  reason: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

