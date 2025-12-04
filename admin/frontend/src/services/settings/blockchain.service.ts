import axios from "axios";
import {
  BlockchainSettings,
  UpdateBlockchainSettingsDto,
} from "@/types/settings/blockchain";
import blockchainSettingsMock from "@/data/mock/blockchain-settings.json";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Client-side service for blockchain settings
 * Uses mock data until backend endpoint is available
 */
export const blockchainSettingsService = {
  /**
   * Get blockchain settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  getSettings: async (): Promise<BlockchainSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.get<BlockchainSettings>(
      `${API_BASE_URL}/settings/blockchain`
    );
    return response.data;
    */

    // Mock data for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    return blockchainSettingsMock as BlockchainSettings;
  },

  /**
   * Update blockchain settings
   * TODO: Replace with actual API call when backend endpoint is ready
   */
  updateSettings: async (
    data: UpdateBlockchainSettingsDto
  ): Promise<BlockchainSettings> => {
    // TODO: Uncomment when backend endpoint is ready
    /*
    const response = await axios.put<BlockchainSettings>(
      `${API_BASE_URL}/settings/blockchain`,
      data
    );
    return response.data;
    */

    // Mock update for now - simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    const current = blockchainSettingsMock as BlockchainSettings;

    // Merge updates (in real implementation, backend handles this)
    return {
      ...current,
      ...data,
      smartContracts: data.smartContracts
        ? data.smartContracts.map((update, index) => ({
            ...current.smartContracts[index],
            ...update,
          }))
        : current.smartContracts,
      tokens: data.tokens
        ? data.tokens.map((update, index) => ({
            ...current.tokens[index],
            ...update,
          }))
        : current.tokens,
      chains: data.chains
        ? data.chains.map((update, index) => ({
            ...current.chains[index],
            ...update,
          }))
        : current.chains,
      defaultChain: data.defaultChain ?? current.defaultChain,
    } as BlockchainSettings;
  },
};

