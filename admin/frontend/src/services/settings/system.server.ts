import { cookies } from "next/headers";
import { SystemSettings } from "@/types/settings/system";
import systemSettingsMock from "@/data/mock/system-settings.json";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching System & Maintenance settings
 * Uses mock data until backend endpoint is available
 */
export const systemSettingsServerService = {
  /**
   * Get System & Maintenance settings (server-side)
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<SystemSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/settings/system`, {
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
      throw new Error(`Failed to fetch system settings: ${response.statusText}`);
    }

    return await response.json();
    */

    // Mock data for now
    return systemSettingsMock as SystemSettings;
  },
};

