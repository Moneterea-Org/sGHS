import axios from "axios";
import {
  SystemSettings,
  UpdateSystemSettingsDto,
} from "@/types/settings/system";
import systemSettingsMock from "@/data/mock/system-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for System & Maintenance settings
 * Uses mock data until backend endpoint is available
 */
export const systemSettingsService = {
  /**
   * Get System & Maintenance settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<SystemSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<SystemSettings>(
      `${API_BASE_URL}/settings/system`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return systemSettingsMock as SystemSettings;
  },

  /**
   * Update System & Maintenance settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  updateSettings: async (
    data: UpdateSystemSettingsDto
  ): Promise<SystemSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<SystemSettings>(
      `${API_BASE_URL}/settings/system`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = systemSettingsMock as SystemSettings;

    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      auditLogging: { ...current.auditLogging, ...data.auditLogging },
      cleanupJobs: {
        auditLogs: {
          ...current.cleanupJobs.auditLogs,
          ...data.cleanupJobs?.auditLogs,
        },
        expiredSessions: {
          ...current.cleanupJobs.expiredSessions,
          ...data.cleanupJobs?.expiredSessions,
        },
        oldNotifications: {
          ...current.cleanupJobs.oldNotifications,
          ...data.cleanupJobs?.oldNotifications,
        },
        temporaryFiles: {
          ...current.cleanupJobs.temporaryFiles,
          ...data.cleanupJobs?.temporaryFiles,
        },
      },
      healthCheck: { ...current.healthCheck, ...data.healthCheck },
    } as SystemSettings;
  },
};

