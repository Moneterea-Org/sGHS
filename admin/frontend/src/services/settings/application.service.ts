import axios from "axios";
import { ApplicationSettings, UpdateApplicationSettingsDto } from "@/types/settings/application";
import applicationSettingsMockData from "@/data/mock/application-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for application configuration settings
 * Uses mock data until backend endpoint is available
 */
export const applicationSettingsService = {
  /**
   * Get application settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: GET /api/settings/application
   */
  getSettings: async (): Promise<ApplicationSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<ApplicationSettings>(
      `${API_BASE_URL}/settings/application`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return applicationSettingsMockData as ApplicationSettings;
  },

  /**
   * Update application settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: PUT /api/settings/application
   * Request body: UpdateApplicationSettingsDto
   */
  updateSettings: async (
    data: UpdateApplicationSettingsDto
  ): Promise<ApplicationSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<ApplicationSettings>(
      `${API_BASE_URL}/settings/application`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = applicationSettingsMockData as ApplicationSettings;
    
    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      ...data,
      server: { ...current.server, ...data.server },
      cors: { ...current.cors, ...data.cors },
      validation: { ...current.validation, ...data.validation },
      cookie: { ...current.cookie, ...data.cookie },
    } as ApplicationSettings;
  },
};

