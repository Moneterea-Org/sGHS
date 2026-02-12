/**
 * Withdrawals (pending + completed redemption) API and types.
 * Backend: GET /transactions/redeem/redemptions?status=... or GET /withdrawals/pending and /withdrawals/completed.
 */
import { z } from "zod";
import { apiClient } from "./client";
import { MOCK_PENDING_WITHDRAWALS } from "@/lib/mock/pending-withdrawals";
import { MOCK_COMPLETED_WITHDRAWALS } from "@/lib/mock/completed-withdrawals";

/** Statuses that indicate a withdrawal is still being processed (not completed/failed/cancelled) */
export const PENDING_WITHDRAWAL_STATUSES = [
  "PENDING",
  "AWAITING_SGHS",
  "SGHS_RECEIVED",
  "PENDING_APPROVAL",
  "APPROVED",
  "BURNING",
  "BURNED",
  "PAYOUT_INITIATED",
] as const;

export type PendingWithdrawalStatus = (typeof PENDING_WITHDRAWAL_STATUSES)[number];

export interface PendingWithdrawal {
  id: string;
  cryptoAmount: number | string;
  fiatAmount?: number;
  status: PendingWithdrawalStatus;
  payoutReference?: string;
  description?: string;
  fiatAccount?: {
    accountName: string;
    provider: string;
    type: "BANK" | "MOMO";
  };
  createdAt: string;
  receivedAt?: string;
  completedAt?: string;
  burnedAt?: string;
}

export interface PendingWithdrawalsResponse {
  withdrawals: PendingWithdrawal[];
  total: number;
}

export const pendingWithdrawalSchema = z.object({
  id: z.string(),
  cryptoAmount: z.union([z.number(), z.string()]),
  fiatAmount: z.number().optional(),
  status: z.enum([
    "PENDING",
    "AWAITING_SGHS",
    "SGHS_RECEIVED",
    "PENDING_APPROVAL",
    "APPROVED",
    "BURNING",
    "BURNED",
    "PAYOUT_INITIATED",
  ]),
  payoutReference: z.string().optional(),
  description: z.string().optional(),
  fiatAccount: z
    .object({
      accountName: z.string(),
      provider: z.string(),
      type: z.enum(["BANK", "MOMO"]),
    })
    .optional(),
  createdAt: z.string(),
  receivedAt: z.string().optional(),
  completedAt: z.string().optional(),
  burnedAt: z.string().optional(),
});

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_WITHDRAWALS !== "false";

/**
 * Get all pending withdrawals (redemptions in progress).
 * Uses mock data when NEXT_PUBLIC_USE_MOCK_WITHDRAWALS is not "false".
 * Backend: GET /transactions/redeem/redemptions?status=PENDING&status=AWAITING_SGHS&... or GET /withdrawals/pending
 */
export async function getPendingWithdrawals(): Promise<PendingWithdrawal[]> {
  if (USE_MOCK) {
    return Promise.resolve(MOCK_PENDING_WITHDRAWALS);
  }
  const statuses = PENDING_WITHDRAWAL_STATUSES.join("&status=");
  const response = await apiClient.get<PendingWithdrawalsResponse>(
    `/transactions/redeem/redemptions?status=${statuses}`
  );
  return response.data.withdrawals ?? response.data["redemptions"] ?? [];
}

/**
 * Get a single pending withdrawal by id.
 * Backend: GET /transactions/redeem/redemptions/:id or GET /withdrawals/pending/:id
 */
export async function getPendingWithdrawalById(
  id: string
): Promise<PendingWithdrawal | null> {
  if (USE_MOCK) {
    const found = MOCK_PENDING_WITHDRAWALS.find((w) => w.id === id) ?? null;
    return Promise.resolve(found);
  }
  try {
    const response = await apiClient.get<PendingWithdrawal>(
      `/transactions/redeem/redemptions/${id}`
    );
    return response.data;
  } catch {
    return null;
  }
}

/** Completed withdrawal: same shape, status COMPLETED and completedAt set */
export type CompletedWithdrawalStatus = "COMPLETED" | "FAILED" | "CANCELLED";

export interface CompletedWithdrawal {
  id: string;
  cryptoAmount: number | string;
  fiatAmount?: number;
  status: CompletedWithdrawalStatus;
  payoutReference?: string;
  description?: string;
  fiatAccount?: {
    accountName: string;
    provider: string;
    type: "BANK" | "MOMO";
  };
  createdAt: string;
  receivedAt?: string;
  completedAt: string;
  burnedAt?: string;
}

const USE_MOCK_COMPLETED = process.env.NEXT_PUBLIC_USE_MOCK_WITHDRAWALS !== "false";

/**
 * Get all completed withdrawals.
 * Backend: GET /transactions/redeem/redemptions?status=COMPLETED or GET /withdrawals/completed
 */
export async function getCompletedWithdrawals(): Promise<CompletedWithdrawal[]> {
  if (USE_MOCK_COMPLETED) {
    return Promise.resolve(MOCK_COMPLETED_WITHDRAWALS);
  }
  const response = await apiClient.get<{ withdrawals?: CompletedWithdrawal[]; redemptions?: CompletedWithdrawal[] }>(
    "/transactions/redeem/redemptions?status=COMPLETED"
  );
  return response.data.withdrawals ?? response.data.redemptions ?? [];
}

/**
 * Get a single completed withdrawal by id.
 */
export async function getCompletedWithdrawalById(
  id: string
): Promise<CompletedWithdrawal | null> {
  if (USE_MOCK_COMPLETED) {
    const found = MOCK_COMPLETED_WITHDRAWALS.find((w) => w.id === id) ?? null;
    return Promise.resolve(found);
  }
  try {
    const response = await apiClient.get<CompletedWithdrawal>(
      `/transactions/redeem/redemptions/${id}`
    );
    return response.data;
  } catch {
    return null;
  }
}

export const withdrawalsApi = {
  getPending: getPendingWithdrawals,
  getPendingById: getPendingWithdrawalById,
  getCompleted: getCompletedWithdrawals,
  getCompletedById: getCompletedWithdrawalById,
};
