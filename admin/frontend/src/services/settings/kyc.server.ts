import { cookies } from "next/headers";
import { KycSettings } from "@/types/settings/kyc";
import kycSettingsMock from "@/data/mock/kyc-settings.json";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching KYC/AML settings
 * Uses mock data until backend endpoint is available
 */
export const kycSettingsServerService = {
  /**
   * Get KYC/AML settings (server-side)
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<KycSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/settings/kyc`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized");
      }
      throw new Error(`Failed to fetch KYC settings: ${response.statusText}`);
    }

    return await response.json();
    */

    // Mock data for now
    return kycSettingsMock as KycSettings;
  },
};

