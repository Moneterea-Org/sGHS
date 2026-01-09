import api from "@/lib/axios";
import { EmailSettings, UpdateEmailSettingsDto } from "@/types/settings/email";

/**
 * Client-side service for email & communication settings
 */
export const emailSettingsService = {
  /**
   * Get email settings
   * Backend endpoint: GET /api/settings/email
   */
  getSettings: async (): Promise<EmailSettings> => {
    const { data } = await api.get<EmailSettings>("/settings/email");
    return data;
  },

  /**
   * Update email settings
   * Backend endpoint: PUT /api/settings/email
   * Request body: UpdateEmailSettingsDto
   */
  updateSettings: async (
    data: UpdateEmailSettingsDto
  ): Promise<EmailSettings> => {
    const { data: updated } = await api.put<EmailSettings>(
      "/settings/email",
      data
    );
    return updated;
  },
};

