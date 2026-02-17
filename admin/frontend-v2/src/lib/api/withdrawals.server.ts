import type {
  PendingWithdrawal,
  CompletedWithdrawal,
  WithdrawalsListResponse,
} from "./withdrawals";
import { getMockWithdrawalsPending, getMockWithdrawalsCompleted } from "./withdrawals.mock";

export async function getWithdrawalsPendingServer(): Promise<
  WithdrawalsListResponse<PendingWithdrawal>
> {
  return getMockWithdrawalsPending();
}

export async function getWithdrawalsCompletedServer(): Promise<
  WithdrawalsListResponse<CompletedWithdrawal>
> {
  return getMockWithdrawalsCompleted();
}
