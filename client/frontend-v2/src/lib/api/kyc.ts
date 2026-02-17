// lib/api/kyc.ts
import { apiClient } from "./client";

export interface KycSubmitResponse {
  message: string;
  kycId: string;
  status: string;
}

export const kycApi = {
  /**
   * Submit KYC application
   */
  async submitKyc(formData: FormData): Promise<KycSubmitResponse> {
    const response = await apiClient.post("/kyc/submit", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  /**
   * Get KYC details
   */
  async getKycDetails(): Promise<any> {
    try {
      const response = await apiClient.get("/kyc/details");
      return response.data;
    } catch (error: any) {
      // 404 is expected for users who haven't submitted KYC yet
      if (error?.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
};

