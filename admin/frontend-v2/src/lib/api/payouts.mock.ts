import type { PendingPayout, CompletedPayout, PayoutsListResponse } from "./payouts";

const now = new Date();
const pad = (n: number) => n.toString().padStart(2, "0");
const iso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00.000Z`;

const basePayout = (id: string, overrides: Partial<PendingPayout> = {}): PendingPayout => ({
  id,
  user: { id: `u-${id}`, email: "user@example.com", name: "Kofi Mensah" },
  amount: 5000,
  currency: "GHS",
  status: "PENDING",
  recipient: { provider: "MTN", accountNumber: "***1234", accountName: "Kofi Mensah" },
  reference: `PAY-${id}`,
  redemptionId: `red-${id}`,
  transactionId: `tx-${id}`,
  createdAt: iso(new Date(now.getTime() - 86400000)),
  ...overrides,
});

export async function getMockPayoutsPending(): Promise<PayoutsListResponse<PendingPayout>> {
  return {
    payouts: [
      basePayout("pay-pend-1", { createdAt: iso(new Date(now.getTime() - 3600000)) }),
      basePayout("pay-pend-2", {
        id: "pay-pend-2",
        user: { id: "u2", email: "ama@example.com", name: "Ama Serwaa" },
        amount: 2000,
      }),
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}

export async function getMockPayoutsCompleted(): Promise<PayoutsListResponse<CompletedPayout>> {
  return {
    payouts: [
      {
        ...basePayout("pay-done-1", { status: "COMPLETED" }),
        processedAt: iso(new Date(now.getTime() - 7200000)),
        paidAt: iso(new Date(now.getTime() - 3600000)),
        payoutReference: "BANK-REF-001",
      },
      {
        ...basePayout("pay-done-2", { status: "COMPLETED", id: "pay-done-2", amount: 10000 }),
        processedAt: iso(new Date(now.getTime() - 86400000)),
        paidAt: iso(new Date(now.getTime() - 43200000)),
        payoutReference: "BANK-REF-002",
      },
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}
