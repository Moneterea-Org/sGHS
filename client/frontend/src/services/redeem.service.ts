import api from "@/lib/axios";

export interface RedeemInitializeRequest {
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}

export interface RedeemPreview {
  cryptoAmount: number;
  processingFee: number;
  fiatAmount: number;
  exchangeRate: number;
  currency: string;
}

export interface FromWallet {
  address: string;
  label: string;
}

export interface ToAccount {
  type: "BANK" | "MOMO";
  provider: string;
  accountNumber: string;
  accountName: string;
}

export interface ChainDetails {
  chainId: string;
  name: string;
}

export interface RedeemDetails {
  fromWallet: FromWallet;
  toAccount: ToAccount;
  chain: ChainDetails;
}

export interface RedeemFees {
  processingFee: number;
  processingFeeRate: string;
  estimatedGasFee: string;
}

export interface RedeemTimeline {
  step1: string;
  step2: string;
  step3: string;
  totalTime: string;
}

export interface RedeemInitializeResponse {
  preview: RedeemPreview;
  details: RedeemDetails;
  fees: RedeemFees;
  timeline: RedeemTimeline;
  message: string;
}

export interface BurnAddress {
  address: string;
  chainId: string;
  chainName: string;
  network: string;
}

export interface AmountToSend {
  amount: number;
  currency: string;
  displayAmount: string;
}

export interface YouWillReceive {
  amount: number;
  currency: string;
  displayAmount: string;
  account: {
    provider: string;
    accountNumber: string;
    accountName: string;
  };
}

export interface RedeemConfirmResponse {
  redemptionId: string;
  status: string;
  burnAddress: BurnAddress;
  amountToSend: AmountToSend;
  youWillReceive: YouWillReceive;
  instructions: string[];
  warnings: string[];
  fees: RedeemFees;
  blockExplorer: string;
  expiresAt: string;
}

export interface BurnAddressResponse {
  chainId: string;
  chainName: string;
  address: string;
  qrCode?: string;
  instructions: string[];
}

export interface RedemptionStatusResponse {
  redemptionId: string;
  status: string;
  statusDetails: {
    step: number;
    message: string;
    progress: number;
    icon: string;
    canCancel: boolean;
  };
  amounts: {
    cryptoAmount: number;
    fiatAmount: number;
    processingFee: number;
    currency: string;
  };
  burnAddress: {
    address: string;
    chainId: string;
  };
  transactions: {
    userTxHash: string | null;
    burnTxHash: string | null;
    userBlockNumber: number | null;
    burnBlockNumber: number | null;
  };
  timeline: {
    initiated: string;
    userConfirmed: string | null;
    tokensReceived: string | null;
    approved: string | null;
    burned: string | null;
    completed: string | null;
    failed: string | null;
  };
  wallet: {
    address: string;
    label: string;
  };
  fiatAccount: {
    type: "BANK" | "MOMO";
    provider: string;
    accountNumber: string;
    accountName: string;
  };
  payout: any | null;
  shouldPoll: boolean;
  pollInterval: number;
  nextAction: string;
}

export const redeemService = {
  // Get burn addresses for all chains
  getBurnAddresses: async (): Promise<BurnAddressResponse[]> => {
    const { data } = await api.get<BurnAddressResponse[]>("/transactions/redeem/burn-addresses");
    return Array.isArray(data) ? data : [];
  },

  // Initialize redemption (get preview)
  initialize: async (request: RedeemInitializeRequest): Promise<RedeemInitializeResponse> => {
    const { data } = await api.post<RedeemInitializeResponse>(
      "/transactions/redeem/initialize",
      request
    );
    return data;
  },

  // Confirm redemption (get burn address)
  confirm: async (request: RedeemInitializeRequest): Promise<RedeemConfirmResponse> => {
    const { data } = await api.post<RedeemConfirmResponse>(
      "/transactions/redeem/confirm",
      request
    );
    return data;
  },

  // Get redemption status
  getStatus: async (redemptionId: string): Promise<RedemptionStatusResponse> => {
    const { data } = await api.get<RedemptionStatusResponse>(
      `/transactions/redeem/redemptions/${redemptionId}/status`
    );
    return data;
  },
};

