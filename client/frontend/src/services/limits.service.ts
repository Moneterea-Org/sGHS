import api from "@/lib/axios";

export interface UserLimits {
  dailyMintLimit?: string;
  dailyMintRemaining?: number;
  dailyMintUsed?: string;
  dailyMinted?: string;
  monthlyMintLimit?: string;
  monthlyMintRemaining?: number;
  monthlyMintUsed?: string;
  monthlyMinted?: string;
  singleMintLimit?: string;
  dailyRedemptionLimit?: string;
  dailyRedemptionRemaining?: number;
  dailyWithdrawn?: string;
  monthlyRedemptionLimit?: string;
  monthlyRedemptionRemaining?: number;
  monthlyWithdrawn?: string;
  singleRedemptionLimit?: string;
  minimumDeposit?: number;
}

export const limitsService = {
  // Get user limits
  getLimits: async (): Promise<UserLimits> => {
    const { data } = await api.get("/limits");
    return data;
  },
};

