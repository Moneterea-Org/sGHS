import axios from "axios";
import {
  BlockchainSettings,
  UpdateBlockchainSettingsDto,
} from "@/types/settings/blockchain";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const blockchainSettingsService = {
  getSettings: async (): Promise<BlockchainSettings> => {
    const response = await axios.get<BlockchainSettings>(
      `${API_BASE_URL}/settings/blockchain`,
      { withCredentials: true }
    );
    return response.data;
  },

  updateSettings: async (
    data: UpdateBlockchainSettingsDto
  ): Promise<BlockchainSettings> => {
    try {
      const response = await axios.put<BlockchainSettings>(
        `${API_BASE_URL}/settings/blockchain`,
        data,
        { withCredentials: true }
      );
      return response.data;
    } catch (error: any) {
      if (error.response) {
        // Backend returned an error response
        const errorMessage = error.response.data?.message || error.response.statusText;
        const errorDetails = error.response.data?.error || '';
        throw new Error(
          errorDetails 
            ? `${errorMessage}: ${errorDetails}` 
            : errorMessage || 'Failed to update blockchain settings'
        );
      }
      throw error;
    }
  },
};

