import type {
  InitiatedMint,
  PendingMint,
  FailedMint,
  CompletedMint,
  MintsListResponse,
} from "./mints";

const now = new Date();
const pad = (n: number) => n.toString().padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00.000Z`;

const baseMint = (
  id: string,
  overrides: Partial<InitiatedMint> = {}
): InitiatedMint => ({
  id,
  user: { id: `u-${id}`, email: "user@example.com", name: "Kofi Mensah" },
  fiatAmount: 5000,
  cryptoAmount: 5000,
  currency: "GHS",
  status: "INITIATED",
  depositId: `dep-${id}`,
  fromAccount: { provider: "MTN", accountNumber: "***1234", accountName: "Kofi Mensah" },
  chainId: "84532",
  createdAt: iso(new Date(now.getTime() - 86400000 * 2)),
  ...overrides,
});

export async function getMockMintsInitiated(): Promise<MintsListResponse<InitiatedMint>> {
  return {
    mints: [
      baseMint("m-init-1", { status: "INITIATED", createdAt: iso(new Date(now.getTime() - 3600000)) }),
      baseMint("m-init-2", { status: "INITIATED", user: { id: "u2", email: "ama@example.com", name: "Ama Serwaa" }, fiatAmount: 2000, cryptoAmount: 2000 }),
      baseMint("m-init-3", { status: "INITIATED", createdAt: iso(new Date(now.getTime() - 7200000)) }),
    ],
    pagination: { total: 3, limit: 20, offset: 0, hasMore: false },
  };
}

export async function getMockMintsPending(): Promise<MintsListResponse<PendingMint>> {
  return {
    mints: [
      baseMint("m-pend-1", { status: "PENDING", id: "m-pend-1" }),
      baseMint("m-pend-2", { status: "PENDING", id: "m-pend-2", fiatAmount: 10000, cryptoAmount: 10000 }),
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}

export async function getMockMintsFailed(): Promise<MintsListResponse<FailedMint>> {
  return {
    mints: [
      {
        ...baseMint("m-fail-1", { status: "FAILED" }),
        failureReason: "Insufficient gas on chain",
        failedAt: iso(new Date(now.getTime() - 86400000)),
      },
      {
        ...baseMint("m-fail-2", { status: "FAILED", id: "m-fail-2" }),
        failureReason: "Transaction reverted",
        failedAt: iso(new Date(now.getTime() - 43200000)),
      },
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}

export async function getMockMintsCompleted(): Promise<MintsListResponse<CompletedMint>> {
  return {
    mints: [
      {
        ...baseMint("m-done-1", { status: "COMPLETED" }),
        completedAt: iso(new Date(now.getTime() - 3600000)),
        txHash: "0xabc123def456",
      },
      {
        ...baseMint("m-done-2", { status: "COMPLETED", id: "m-done-2", fiatAmount: 15000, cryptoAmount: 15000 }),
        completedAt: iso(new Date(now.getTime() - 86400000)),
        txHash: "0x789ghi012jkl",
      },
    ],
    pagination: { total: 2, limit: 20, offset: 0, hasMore: false },
  };
}
