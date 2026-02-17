import api from "@/lib/axios";
import {
  CreateRedeemFeeRequest,
  CreateRedeemFeeResponse,
  RedeemFee,
} from "@/types/redeem-fees";

export const redeemFeesService = {
  // Create a new redeem fee
  createFee: async (request: CreateRedeemFeeRequest): Promise<CreateRedeemFeeResponse> => {
    const { data } = await api.post<CreateRedeemFeeResponse>(
      "/staff/redemptions/fees/create",
      request
    );
    return data;
  },

  // Get all redeem fees (if endpoint exists)
  getFees: async (): Promise<RedeemFee[]> => {
    const { data } = await api.get<RedeemFee[]>("/staff/redemptions/fees");
    return Array.isArray(data) ? data : [];
  },

  // Get active redeem fee (if endpoint exists)
  getActiveFee: async (): Promise<RedeemFee | null> => {
    try {
      const { data } = await api.get<RedeemFee>("/staff/redemptions/fees/active");
      return data;
    } catch (error) {
      return null;
    }
  },

  // Get fee by ID
  getFeeById: async (id: string): Promise<RedeemFee> => {
    const { data } = await api.get<RedeemFee>(`/staff/redemptions/fees/${id}`);
    return data;
  },
};

