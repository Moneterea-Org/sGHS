import type { PendingPayout, CompletedPayout, PayoutsListResponse } from "./payouts";
import { getMockPayoutsPending, getMockPayoutsCompleted } from "./payouts.mock";

export async function getPayoutsPendingServer(): Promise<PayoutsListResponse<PendingPayout>> {
  return getMockPayoutsPending();
}

export async function getPayoutsCompletedServer(): Promise<PayoutsListResponse<CompletedPayout>> {
  return getMockPayoutsCompleted();
}
