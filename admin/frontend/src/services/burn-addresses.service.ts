import api from "@/lib/axios";
import {
  BurnAddressesResponse,
  AddBurnWalletRequest,
  AddBurnWalletResponse,
  DeactivateBurnWalletResponse,
  BurnWalletBalance,
  ActiveChain,
} from "@/types/burn-addresses";

export const burnAddressesService = {
  // Get all burn addresses (public addresses for users)
  getBurnAddresses: async (): Promise<BurnAddressesResponse> => {
    const { data } = await api.get<any>("/staff/blockchain-config/burn-wallets");
    
    // Normalize response - API might return array or object
    if (Array.isArray(data)) {
      // Convert array to expected format
      const burnAddresses = data.map((item: any) => ({
        walletId: item.walletId, // Use walletId from backend
        chainId: item.chainId,
        chainName: item.chainName,
        address: item.address,
        isActive: item.isActive ?? true, // Default to true if not provided
        qrCode: item.qrCode, // Include qrCode if present
      }));
      
      // Combine instructions from all addresses or use first one's instructions
      const instructions = data[0]?.instructions 
        ? (Array.isArray(data[0].instructions) 
            ? data[0].instructions.join("\n") 
            : data[0].instructions)
        : "";
      
      return {
        burnAddresses,
        instructions,
      };
    }
    
    // If already in expected format, return as is
    return data as BurnAddressesResponse;
  },

  // Add a new burn wallet (staff only)
  addBurnWallet: async (request: AddBurnWalletRequest): Promise<AddBurnWalletResponse> => {
    const { data } = await api.post<AddBurnWalletResponse>(
      "/staff/blockchain-config/burn-wallets/add",
      request
    );
    return data;
  },

  // Deactivate a burn wallet
  deactivateBurnWallet: async (walletId: string, action?: "activate" | "deactivate"): Promise<DeactivateBurnWalletResponse> => {
    const { data } = await api.post<DeactivateBurnWalletResponse>(
      `/staff/blockchain-config/burn-wallets/${walletId}/toggle-status`
    );
    return data;
  },

  // Get burn wallet balance
  getBurnWalletBalance: async (walletId: string): Promise<BurnWalletBalance> => {
    const { data } = await api.get<BurnWalletBalance>(
      `/staff/blockchain-config/burn-wallets/${walletId}/balance`
    );
    return data;
  },

  // Get active chains
  getActiveChains: async (): Promise<ActiveChain[]> => {
    const { data } = await api.get<ActiveChain[]>(
      "/staff/blockchain-config/active-chains"
    );
    return data;
  },
};

