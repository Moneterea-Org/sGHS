import api from "@/lib/axios";

export interface MintRequest {
  amount: string;
  chainId: string;
  walletId: string;
  fiatAccountId: string;
  idempotencyKey?: string;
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
    // Generate idempotency key if not provided: timestamp + random string (alphanumeric with dashes/underscores, max 100 chars)
    const idempotencyKey =
      data.idempotencyKey ||
      `mint-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`.substring(0, 100);

    const payload = {
      ...data,
      idempotencyKey,
    };

    const { data: response } = await api.post("/transactions/token/mint", payload);
    return response;
  },
};

