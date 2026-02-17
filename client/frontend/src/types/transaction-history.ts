export type TransactionType = "DEPOSIT" | "WITHDRAWAL" | "TRANSFER";

export type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: string;
  currency: string;
  balanceAfter: string;
  reference: string;
  description: string;
  status: TransactionStatus;
  createdAt: string;
  completedAt: string | null;
}

export interface TransactionHistoryPagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface TransactionHistoryResponse {
  transactions: Transaction[];
  pagination: TransactionHistoryPagination;
}

// Extended transaction with fiat account info (for dashboard)
export interface TransactionWithFiatAccount {
  id: string;
  type: TransactionType;
  amount: string;
  currency: string;
  balanceAfter: string;
  reference: string;
  description: string;
  status: TransactionStatus;
  fiatAccount?: {
    name: string;
    provider: string;
    type: "BANK" | "MOBILE_MONEY";
  };
  createdAt: string;
  completedAt: string | null;
}

export interface TransactionHistoryWithFiatAccount {
  transactions: TransactionWithFiatAccount[];
  pagination: TransactionHistoryPagination;
}

// New deposits response structure
export interface Deposit {
  id: string;
  amount: number;
  currency: string;
  status: string; // API returns: "PENDING", "COMPLETED", etc.
  paymentMethod: "BANK_TRANSFER" | "MOBILE_MONEY";
  reference: string;
  account: {
    id: string;
    type: "BANK" | "MOMO"; // API returns "MOMO" not "MOBILE_MONEY"
    provider: string;
    accountNumber: string;
    accountName: string;
  };
  description: string;
  createdAt: string;
  completedAt: string | null;
  metadata?: {
    [key: string]: any;
  };
}

export interface DepositsResponse {
  deposits: Deposit[];
  total: number;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

