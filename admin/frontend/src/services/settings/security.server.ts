import { cookies } from "next/headers";
import { SecuritySettings } from "@/types/settings/security";
import securitySettingsMockData from "@/data/mock/security-settings.json";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching security settings
 * Uses mock data until backend endpoint is available
 */
export const securitySettingsServerService = {
  /**
   * Get security settings (server-side)
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: GET /api/settings/security
   */
  getSettings: async (): Promise<SecuritySettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/settings/security`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized");
      }
      throw new Error(`Failed to fetch security settings: ${response.statusText}`);
    }

    return await response.json();
    */

    // Mock data for now
    return securitySettingsMockData as SecuritySettings;
  },
};

