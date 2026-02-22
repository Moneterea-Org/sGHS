import { cookies } from "next/headers";
import type { KycStatsResponse } from "./kyc";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:40000/api";

function getDefaultKycStatsResponse(): KycStatsResponse {
  const emptyStats = { total: 0, pending: 0, approved: 0, rejected: 0 };
  return {
    standard: { ...emptyStats },
    business: { ...emptyStats },
    combined: { ...emptyStats },
    riskRatings: { low: 0, medium: 0, high: 0, prohibited: 0 },
    processingTimes: {
      overallAverage: 0,
      individual: { average: 0, median: 0, fastest: 0, slowest: 0 },
      business: { average: 0, median: 0, fastest: 0, slowest: 0 },
    },
  };
}

/**
 * Fetch KYC stats on the server (same pattern as mints/dashboard).
 * Forwards cookies for auth. On 401/404/502 or any non-ok response, returns
 * default empty stats so the page still renders and the client can refetch.
 */
export async function getKycStatsServer(): Promise<KycStatsResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const response = await fetch(`${API_BASE_URL}/staff/kyc/stats`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 401) {
      return getDefaultKycStatsResponse();
    }
    if (response.status === 404 || response.status === 502) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[kyc.server] GET /staff/kyc/stats returned ${response.status}. Returning default stats.`
        );
      }
      return getDefaultKycStatsResponse();
    }
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `[kyc.server] GET /staff/kyc/stats failed: ${response.status} ${response.statusText}. Returning default stats.`
      );
    }
    return getDefaultKycStatsResponse();
  }

  const data = (await response.json()) as KycStatsResponse;
  return data;
}
