import { cookies } from "next/headers";

import type {
  InitiatedMint,
  PendingMint,
  FailedMint,
  CompletedMint,
  MintsListResponse,
} from "./mints";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

type MintStatusFilter = "INITIATED" | "PENDING" | "FAILED" | "COMPLETED";

interface BackendMintTransaction {
  id: string;
  amount: string | number;
  currency?: string | null;
  status?: string | null;
  txHash?: string | null;
  depositId?: string | null;
  chainId?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  metadata?: Record<string, unknown> | null;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  deposit?: {
    id: string;
    fiatAmount: string | number;
    fiatCurrency: string;
    paymentReference?: string | null;
    paymentMethod?: string | null;
    fiatAccount?: {
      id: string;
      accountName: string;
      accountNumber: string;
      provider: string;
      type: string;
    } | null;
  } | null;
}

interface BackendMintsResponse {
  transactions: BackendMintTransaction[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

const normalizeAmount = (value: string | number | undefined | null) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toMintSummary = (transaction: BackendMintTransaction) => {
  const amount = normalizeAmount(transaction.amount);
  const fiatAmount = transaction.deposit?.fiatAmount
    ? normalizeAmount(transaction.deposit.fiatAmount)
    : amount;

  return {
    id: transaction.id,
    user: transaction.user
      ? {
          id: transaction.user.id,
          email: transaction.user.email,
          name: `${transaction.user.firstName} ${transaction.user.lastName}`.trim(),
        }
      : null,
    fiatAmount,
    cryptoAmount: amount,
    currency: transaction.deposit?.fiatCurrency || transaction.currency || "GHS",
    status: transaction.status ?? "PENDING",
    depositId: transaction.depositId ?? null,
    fromAccount: transaction.deposit?.fiatAccount
      ? {
          provider: transaction.deposit.fiatAccount.provider,
          accountNumber: transaction.deposit.fiatAccount.accountNumber,
          accountName: transaction.deposit.fiatAccount.accountName,
        }
      : null,
    chainId: transaction.chainId ?? null,
    txHash: transaction.txHash ?? null,
    createdAt: transaction.createdAt,
    completedAt: transaction.completedAt ?? transaction.confirmedAt ?? null,
    metadata: transaction.metadata ?? null,
  };
};

async function getMintsByStatusServer<T>(status: MintStatusFilter): Promise<MintsListResponse<T>> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");

  const searchParams = new URLSearchParams();
  searchParams.set("status", status);
  searchParams.set("limit", "20");
  searchParams.set("offset", "0");

  const response = await fetch(
    `${API_BASE_URL}/transactions/token/mints?${searchParams.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    if (response.status === 401) {
      return {
        mints: [],
        pagination: {
          total: 0,
          limit: 20,
          offset: 0,
          hasMore: false,
        },
      };
    }

    if (response.status === 404) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[mintsServer] GET /transactions/token/mints returned 404 for status=${status}. Returning empty result.`,
        );
      }

      return {
        mints: [],
        pagination: {
          total: 0,
          limit: 20,
          offset: 0,
          hasMore: false,
        },
      };
    }

    throw new Error(`Failed to fetch ${status.toLowerCase()} mints: ${response.statusText}`);
  }

  const data = (await response.json()) as BackendMintsResponse;

  return {
    mints: data.transactions.map((transaction) => toMintSummary(transaction) as T),
    pagination: data.pagination,
  };
}

export async function getMintsInitiatedServer(): Promise<MintsListResponse<InitiatedMint>> {
  return getMintsByStatusServer<InitiatedMint>("INITIATED");
}

export async function getMintsPendingServer(): Promise<MintsListResponse<PendingMint>> {
  return getMintsByStatusServer<PendingMint>("PENDING");
}

export async function getMintsFailedServer(): Promise<MintsListResponse<FailedMint>> {
  return getMintsByStatusServer<FailedMint>("FAILED");
}

export async function getMintsCompletedServer(): Promise<MintsListResponse<CompletedMint>> {
  return getMintsByStatusServer<CompletedMint>("COMPLETED");
}
