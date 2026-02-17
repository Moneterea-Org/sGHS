import api from "@/lib/axios";

export interface TokenBalancePerChain {
  chainId: string;
  chainName: string;
  balance: number;
  platformTracked: {
    minted: number;
    burned: number;
    net: number;
  };
  externalActivity: {
    detected: boolean;
    difference: number;
    explanation: string;
  };
  lastSynced: string | null;
}

export interface UserBalances {
  fiat: {
    available: number;
    pending: number;
    currency: string;
  };
  token: {
    balance: number;
    perChain: TokenBalancePerChain[];
    platformTracked: {
      minted: number;
      burned: number;
      net: number;
    };
    externalActivity: {
      detected: boolean;
      difference: number;
      explanation: string;
    };
    currency: string;
    lastSynced: string | null;
  };
}

export const balancesService = {
  // Get user balances
  getBalances: async (): Promise<UserBalances> => {
    const { data } = await api.get("/users/balances");
    return data;
  },
};

