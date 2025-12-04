import axios from "axios";
import {
  SessionSettings,
  UpdateSessionSettingsDto,
} from "@/types/settings/session";
import sessionSettingsMock from "@/data/mock/session-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for Session & Access Control settings
 * Uses mock data until backend endpoint is available
 */
export const sessionSettingsService = {
  /**
   * Get Session & Access Control settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<SessionSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<SessionSettings>(
      `${API_BASE_URL}/settings/session`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return sessionSettingsMock as SessionSettings;
  },

  /**
   * Update Session & Access Control settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  updateSettings: async (
    data: UpdateSessionSettingsDto
  ): Promise<SessionSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<SessionSettings>(
      `${API_BASE_URL}/settings/session`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = sessionSettingsMock as SessionSettings;

    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      superAdmin: { ...current.superAdmin, ...data.superAdmin },
      staff: { ...current.staff, ...data.staff },
      sessionPolicies: {
        ...current.sessionPolicies,
        ...data.sessionPolicies,
      },
    } as SessionSettings;
  },
};

