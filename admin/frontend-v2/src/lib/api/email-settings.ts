import { apiClient } from "./client";

export type EmailProviderType = "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";

export interface EmailProviderConfig {
  id?: string;
  provider: EmailProviderType;
  apiKey: string;
  fromEmail: string;
  fromName: string;
  enabled: boolean;
}

export interface EmailSettingsResponse {
  providers: EmailProviderConfig[];
  defaultProvider: EmailProviderType;
  securityEmail: string;
  providerAssignment: {
    notifications: EmailProviderType;
    marketing: EmailProviderType;
    securityAlerts: EmailProviderType;
    systemUpdates: EmailProviderType;
    transactional: EmailProviderType;
  };
  branding: {
    frontendUrl: string;
    emailSignature: string | null;
    companyName: string;
    companyLogo: string | null;
    primaryColor: string;
    secondaryColor: string;
  };
  preferences: {
    enableNotifications: boolean;
    enableMarketing: boolean;
    enableSecurityAlerts: boolean;
    enableSystemUpdates: boolean;
  };
}

export interface UpdateEmailSettingsRequest {
  providers?: EmailProviderConfig[];
  defaultProvider?: EmailProviderType;
  securityEmail?: string;
  providerAssignment?: Partial<{
    notifications: EmailProviderType;
    marketing: EmailProviderType;
    securityAlerts: EmailProviderType;
    systemUpdates: EmailProviderType;
    transactional: EmailProviderType;
  }>;
  branding?: Partial<{
    frontendUrl: string;
    emailSignature: string;
    companyName: string;
    companyLogo: string | null;
    primaryColor: string;
    secondaryColor: string;
  }>;
  preferences?: Partial<{
    enableNotifications: boolean;
    enableMarketing: boolean;
    enableSecurityAlerts: boolean;
    enableSystemUpdates: boolean;
  }>;
}

export const emailSettingsApi = {
  async get(): Promise<EmailSettingsResponse> {
    const response = await apiClient.get<EmailSettingsResponse>("/settings/email");
    return response.data;
  },

  async update(data: UpdateEmailSettingsRequest): Promise<EmailSettingsResponse> {
    const response = await apiClient.put<EmailSettingsResponse>("/settings/email", data);
    return response.data;
  },
};

