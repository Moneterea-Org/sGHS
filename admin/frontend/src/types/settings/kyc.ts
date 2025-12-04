export type KycProvider = "mock" | "external" | "dojah";

export interface KycProviderConfig {
  provider: KycProvider;
  apiKey: string; // Masked in UI
  apiUrl: string | null;
  enabled: boolean;
}

export interface KycVerificationSettings {
  documentVerification: boolean;
  livenessCheck: boolean;
  addressVerification: boolean;
  sanctionsScreening: boolean;
}

export interface KycConfidenceThresholds {
  minimumConfidenceScore: number; // 0-100
  manualReviewThreshold: number; // 0-100
}

export interface KycSettings {
  provider: KycProviderConfig;
  verification: KycVerificationSettings;
  thresholds: KycConfidenceThresholds;
}

export interface UpdateKycSettingsDto {
  provider?: Partial<KycProviderConfig>;
  verification?: Partial<KycVerificationSettings>;
  thresholds?: Partial<KycConfidenceThresholds>;
}

