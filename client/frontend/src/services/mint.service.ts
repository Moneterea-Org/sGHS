import api from "@/lib/axios";

export interface MintRequest {
  amount: string;
  chainId: string;
  walletId: string;
  fiatAccountId: string;
}

export interface MintResponse {
  id: string;
  amount: string;
  chainId: string;
  walletId: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  transactionHash?: string;
  createdAt: string;
}

export const mintService = {
  // Mint sGHS tokens
  mint: async (data: MintRequest): Promise<MintResponse> => {
    const { data: response } = await api.post("/transactions/token/mint", data);
    return response;
  },
};

