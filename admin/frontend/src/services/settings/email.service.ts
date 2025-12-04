import axios from "axios";
import { EmailSettings, UpdateEmailSettingsDto } from "@/types/settings/email";
import emailSettingsMockData from "@/data/mock/email-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for email & communication settings
 * Uses mock data until backend endpoint is available
 */
export const emailSettingsService = {
  /**
   * Get email settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: GET /api/settings/email
   */
  getSettings: async (): Promise<EmailSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<EmailSettings>(
      `${API_BASE_URL}/settings/email`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return emailSettingsMockData as EmailSettings;
  },

  /**
   * Update email settings
   * TODO: Replace with actual API call when backend endpoint is ready
   * 
   * Backend endpoint: PUT /api/settings/email
   * Request body: UpdateEmailSettingsDto
   */
  updateSettings: async (
    data: UpdateEmailSettingsDto
  ): Promise<EmailSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<EmailSettings>(
      `${API_BASE_URL}/settings/email`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = emailSettingsMockData as EmailSettings;
    
    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      ...data,
      providers: data.providers ?? current.providers,
      defaultProvider: data.defaultProvider ?? current.defaultProvider,
      securityEmail: data.securityEmail ?? current.securityEmail,
      providerAssignment: { ...current.providerAssignment, ...data.providerAssignment },
      branding: { ...current.branding, ...data.branding },
      templates: { ...current.templates, ...(data.templates || {}) },
      preferences: { ...current.preferences, ...data.preferences },
    } as EmailSettings;
  },
};

