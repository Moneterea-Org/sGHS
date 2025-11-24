export type TierLevel = 'TIER_1' | 'TIER_2' | 'TIER_3';

export interface TierLimits {
  tier: TierLevel;
  singleTransaction: number;
  dailyTransaction: number;
  monthlyTransaction: number;
  singleMint: number;
  dailyMint: number;
  monthlyMint: number;
  singleRedemption: number;
  dailyRedemption: number;
  monthlyRedemption: number;
}

export interface TierDetails extends TierLimits {}

export interface UpdateTierLimitsRequest {
  singleTransaction?: number;
  dailyTransaction?: number;
  monthlyTransaction?: number;
  singleMint?: number;
  dailyMint?: number;
  monthlyMint?: number;
  singleRedemption?: number;
  dailyRedemption?: number;
  monthlyRedemption?: number;
}

export interface UpdateTierLimitsResponse {
  success: boolean;
  message: string;
  tier: TierLevel;
  updatedLimits: TierLimits;
  effectiveFrom: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

