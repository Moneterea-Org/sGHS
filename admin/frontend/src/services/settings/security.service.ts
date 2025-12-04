import axios from "axios";
import { SecuritySettings, UpdateSecuritySettingsDto } from "@/types/settings/security";
import securitySettingsMockData from "@/data/mock/security-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for security settings
 * Uses mock data until backend endpoint is available
 */
export const securitySettingsService = {
  /**
   * Get security settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: GET /api/settings/security
   */
  getSettings: async (): Promise<SecuritySettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<SecuritySettings>(
      `${API_BASE_URL}/settings/security`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return securitySettingsMockData as SecuritySettings;
  },

  /**
   * Update security settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: PUT /api/settings/security
   * Request body: UpdateSecuritySettingsDto
   */
  updateSettings: async (
    data: UpdateSecuritySettingsDto
  ): Promise<SecuritySettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<SecuritySettings>(
      `${API_BASE_URL}/settings/security`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = securitySettingsMockData as SecuritySettings;
    
    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      ...data,
      jwt: { ...current.jwt, ...data.jwt },
      password: { ...current.password, ...data.password },
      mfa: { ...current.mfa, ...data.mfa },
      apiKey: { ...current.apiKey, ...data.apiKey },
      ipValidation: { ...current.ipValidation, ...data.ipValidation },
      accountLockout: { ...current.accountLockout, ...data.accountLockout },
    } as SecuritySettings;
  },
};

