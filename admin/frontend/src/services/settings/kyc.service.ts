import axios from "axios";
import { KycSettings, UpdateKycSettingsDto } from "@/types/settings/kyc";
import kycSettingsMock from "@/data/mock/kyc-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for KYC/AML settings
 * Uses mock data until backend endpoint is available
 */
export const kycSettingsService = {
  /**
   * Get KYC/AML settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<KycSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<KycSettings>(
      `${API_BASE_URL}/settings/kyc`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return kycSettingsMock as KycSettings;
  },

  /**
   * Update KYC/AML settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  updateSettings: async (data: UpdateKycSettingsDto): Promise<KycSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<KycSettings>(
      `${API_BASE_URL}/settings/kyc`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = kycSettingsMock as KycSettings;

    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      provider: { ...current.provider, ...data.provider },
      verification: { ...current.verification, ...data.verification },
      thresholds: { ...current.thresholds, ...data.thresholds },
    } as KycSettings;
  },
};

