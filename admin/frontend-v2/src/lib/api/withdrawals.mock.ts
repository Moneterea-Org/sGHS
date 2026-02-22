import type {
  PendingWithdrawal,
  CompletedWithdrawal,
  WithdrawalsListResponse,
} from "./withdrawals";

const now = new Date();
const pad = (n: number) => n.toString().padStart(2, "0");
const iso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00.000Z`;

const baseWithdrawal = (
  id: string,
  overrides: Partial<PendingWithdrawal> = {}
): PendingWithdrawal => ({
  id,
  user: { id: `u-${id}`, email: "user@example.com", name: "Kofi Mensah" },
  amount: 3000,
  currency: "GHS",
  status: "PENDING",
  toWallet: { address: "0x1234...abcd", chainId: "84532" },
  transactionId: `tx-${id}`,
  createdAt: iso(new Date(now.getTime() - 86400000)),
  ...overrides,
});

export async function getMockWithdrawalsPending(): Promise<
  WithdrawalsListResponse<PendingWithdrawal>
> {
  return {
    withdrawals: [
      baseWithdrawal("w-pend-1", { createdAt: iso(new Date(now.getTime() - 3600000)) }),
      baseWithdrawal("w-pend-2", {
        id: "w-pend-2",
        user: { id: "u2", email: "ama@example.com", name: "Ama Serwaa" },
        amount: 5000,
      }),
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}

export async function getMockWithdrawalsCompleted(): Promise<
  WithdrawalsListResponse<CompletedWithdrawal>
> {
  return {
    withdrawals: [
      {
        ...baseWithdrawal("w-done-1", { status: "COMPLETED" }),
        processedAt: iso(new Date(now.getTime() - 3600000)),
        txHash: "0xabc123def456",
      },
      {
        ...baseWithdrawal("w-done-2", { status: "COMPLETED", id: "w-done-2", amount: 8000 }),
        processedAt: iso(new Date(now.getTime() - 86400000)),
        txHash: "0x789ghi012jkl",
      },
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}
