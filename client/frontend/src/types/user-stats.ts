export interface UserStats {
  deposits: {
    total: string;
    count: number;
  };
  withdrawals: {
    total: string;
    count: number;
  };
  refunds: {
    total: string;
    count: number;
  };
  fees: {
    total: string;
    count: number;
  };
}

export interface TransactionWithFiatAccount {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER";
  amount: string;
  currency: string;
  balanceAfter: string;
  reference: string;
  description: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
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
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

