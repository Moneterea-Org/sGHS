import { cookies } from "next/headers";
import type { DashboardDataResponse } from "./dashboard";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

function getDefaultDashboardData(): DashboardDataResponse {
  return {
    metrics: {
      totalReserveValue: 0,
      reserveChange: 0,
      activeUsers: 0,
      userChange: 0,
      dailyTransactions: 0,
      transactionChange: 0,
      complianceScore: 0,
      complianceChange: 0,
    },
    transactionData: [],
    reserveBreakdown: [],
    recentTransactions: [],
    complianceItems: [],
    userGrowth: [],
    userDemographics: [],
    regionsData: [],
    onchainChains: [],
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Fetch dashboard data on the server (same pattern as mints).
 * Forwards cookies for auth. On 401/404 or any non-ok response, returns
 * default empty data so the page still renders and the client can refetch.
 */
export async function getDashboardDataServer(): Promise<DashboardDataResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const response = await fetch(`${API_BASE_URL}/dashboard`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 401) {
      return getDefaultDashboardData();
    }
    if (response.status === 404 || response.status === 502) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[dashboard.server] GET /dashboard returned ${response.status}. Returning default data.`
        );
      }
      return getDefaultDashboardData();
    }
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `[dashboard.server] GET /dashboard failed: ${response.status} ${response.statusText}. Returning default data.`
      );
    }
    return getDefaultDashboardData();
  }

  const data = (await response.json()) as DashboardDataResponse;
  return data;
}
