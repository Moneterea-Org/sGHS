export interface UserLimits {
  id: string;
  userId: string;
  singleTransactionLimit: string;
  dailyTransactionLimit: string;
  monthlyTransactionLimit: string;
  singleMintLimit: string;
  dailyMintLimit: string;
  monthlyMintLimit: string;
  singleRedemptionLimit: string;
  dailyRedemptionLimit: string;
  monthlyRedemptionLimit: string;
  dailyTransactionSpent: string;
  monthlyTransactionSpent: string;
  transactionLastReset: string;
  dailyMinted: string;
  monthlyMinted: string;
  mintLastReset: string;
  dailyWithdrawn: string;
  monthlyWithdrawn: string;
  withdrawalLastReset: string;
  limitsType: "DEFAULT" | "CUSTOM" | "TEMPORARY";
  basedOnKycTier: boolean;
  customReason: string | null;
  setBy: string | null;
  setAt: string | null;
  expiresAt: string | null;
  riskAdjustment: "NONE" | "INCREASED" | "REDUCED";
  adjustmentNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

