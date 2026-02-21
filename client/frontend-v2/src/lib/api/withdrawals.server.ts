/**
 * Server-side fetch for withdrawals (for initial data / RSC).
 * Uses cookies for auth when not using mock.
 */
import { cookies } from "next/headers";
import type { PendingWithdrawal, CompletedWithdrawal } from "./withdrawals";
import { MOCK_PENDING_WITHDRAWALS } from "@/lib/mock/pending-withdrawals";
import { MOCK_COMPLETED_WITHDRAWALS } from "@/lib/mock/completed-withdrawals";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_WITHDRAWALS !== "false";

export async function getPendingWithdrawalsServer(): Promise<PendingWithdrawal[]> {
  if (USE_MOCK) {
    return MOCK_PENDING_WITHDRAWALS;
  }
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");
  const statuses = "PENDING&status=AWAITING_SGHS&status=SGHS_RECEIVED&status=PENDING_APPROVAL&status=APPROVED&status=BURNING&status=BURNED&status=PAYOUT_INITIATED";
  const response = await fetch(
    `${API_BASE_URL}/transactions/redeem/redemptions?status=${statuses}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      cache: "no-store",
    }
  );
  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch pending withdrawals: ${response.statusText}`);
  }
  const data = await response.json();
  return data.withdrawals ?? data.redemptions ?? [];
}

export async function getCompletedWithdrawalsServer(): Promise<CompletedWithdrawal[]> {
  if (USE_MOCK) {
    return MOCK_COMPLETED_WITHDRAWALS;
  }
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");
  const response = await fetch(
    `${API_BASE_URL}/transactions/redeem/redemptions?status=COMPLETED`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      cache: "no-store",
    }
  );
  if (!response.ok) {
    if (response.status === 401) return [];
    throw new Error(`Failed to fetch completed withdrawals: ${response.statusText}`);
  }
  const data = await response.json();
  return data.withdrawals ?? data.redemptions ?? [];
}
