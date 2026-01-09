export type EmailProvider = "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";

export type EmailTemplateType =
  | "email_verification"
  | "kyc_approved"
  | "kyc_action_required"
  | "fiat_deposit_received"
  | "mint_success"
  | "redemption_initiated"
  | "fiat_disbursed"
  | "password_reset"
  | "new_login_alert"
  | "monthly_attestation"
  | "auth_otp_code"
  | "auth_magic_link"
  | "auth_device_verify"
  | "auth_password_changed";

export interface EmailTemplate {
  type: EmailTemplateType;
  subject: string; // Email subject line
  html: string; // HTML content
  text?: string; // Plain text fallback (optional)
  enabled: boolean; // Whether this template is enabled
}

export interface EmailProviderConfig {
  id?: string; // Provider ID (for updates)
  provider: EmailProvider;
  apiKey: string; // API key for the provider (masked when reading, plain text when updating)
  fromEmail: string; // Default sender email
  fromName: string; // Default sender name
  enabled: boolean; // Whether this provider is enabled
}

export interface EmailSettings {
  // Email Provider Configuration
  providers: EmailProviderConfig[]; // Multiple provider configurations
  defaultProvider: EmailProvider; // Default provider to use
  securityEmail: string; // Security team email

  // Provider Assignment for Specific Alerts
  providerAssignment: {
    notifications: EmailProvider; // Provider for general notifications
    marketing: EmailProvider; // Provider for marketing emails
    securityAlerts: EmailProvider; // Provider for security alerts
    systemUpdates: EmailProvider; // Provider for system updates
    transactional: EmailProvider; // Provider for transactional emails
  };

  // Email Templates & Branding
  branding: {
    frontendUrl: string; // Base URL for email links
    emailSignature: string; // Customizable email footer
    companyName: string; // Company name for branding
    companyLogo: string | null; // Logo URL for emails
    primaryColor: string; // Primary brand color (hex)
    secondaryColor: string; // Secondary brand color (hex)
  };

  // Email Preferences
  preferences: {
    enableNotifications: boolean; // Enable email notifications
    enableMarketing: boolean; // Enable marketing emails
    enableSecurityAlerts: boolean; // Enable security alert emails
    enableSystemUpdates: boolean; // Enable system update emails
  };

  // Email Templates
  templates: {
    email_verification?: EmailTemplate;
    kyc_approved?: EmailTemplate;
    kyc_action_required?: EmailTemplate;
    fiat_deposit_received?: EmailTemplate;
    mint_success?: EmailTemplate;
    redemption_initiated?: EmailTemplate;
    fiat_disbursed?: EmailTemplate;
    password_reset?: EmailTemplate;
    new_login_alert?: EmailTemplate;
    monthly_attestation?: EmailTemplate;
    auth_otp_code?: EmailTemplate;
    auth_magic_link?: EmailTemplate;
    auth_device_verify?: EmailTemplate;
    auth_password_changed?: EmailTemplate;
  };
}

export interface UpdateEmailSettingsDto {
  providers?: EmailProviderConfig[];
  defaultProvider?: EmailProvider;
  securityEmail?: string;
  providerAssignment?: Partial<EmailSettings["providerAssignment"]>;
  branding?: Partial<EmailSettings["branding"]>;
  templates?: Partial<EmailSettings["templates"]>;
  preferences?: Partial<EmailSettings["preferences"]>;
}

