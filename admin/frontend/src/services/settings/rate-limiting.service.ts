import axios from "axios";
import {
  RateLimitingSettings,
  UpdateRateLimitingSettingsDto,
} from "@/types/settings/rate-limiting";
import rateLimitingSettingsMock from "@/data/mock/rate-limiting-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for Rate Limiting & Validation settings
 * Uses mock data until backend endpoint is available
 */
export const rateLimitingSettingsService = {
  /**
   * Get Rate Limiting & Validation settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<RateLimitingSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<RateLimitingSettings>(
      `${API_BASE_URL}/settings/rate-limiting`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return rateLimitingSettingsMock as RateLimitingSettings;
  },

  /**
   * Update Rate Limiting & Validation settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  updateSettings: async (
    data: UpdateRateLimitingSettingsDto
  ): Promise<RateLimitingSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<RateLimitingSettings>(
      `${API_BASE_URL}/settings/rate-limiting`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = rateLimitingSettingsMock as RateLimitingSettings;

    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      global: { ...current.global, ...data.global },
      endpoints: {
        auth: { ...current.endpoints.auth, ...data.endpoints?.auth },
        api: { ...current.endpoints.api, ...data.endpoints?.api },
        upload: { ...current.endpoints.upload, ...data.endpoints?.upload },
      },
      throttling: { ...current.throttling, ...data.throttling },
      validation: { ...current.validation, ...data.validation },
    } as RateLimitingSettings;
  },
};

