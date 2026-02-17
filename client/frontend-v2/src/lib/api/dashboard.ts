import { apiClient } from "./client";
import type { BalancesResponse } from "./balances";
import type { Deposit } from "./deposits";
import type { TransactionStatsResponse } from "./stats";

export interface DashboardSummaryResponse {
  balances: BalancesResponse;
  stats: TransactionStatsResponse;
  deposits: Deposit[];
}

export const dashboardApi = {
  async getSummary(): Promise<DashboardSummaryResponse> {
    const response = await apiClient.get<DashboardSummaryResponse>("/dashboard/summary");
    return response.data;
  },
};
