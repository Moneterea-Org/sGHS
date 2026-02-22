import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoUtil } from '../utils/crypto.util';
import { EmailProviderType } from '@prisma/client';

export interface EmailProviderConfig {
  id?: string;
  provider: EmailProviderType;
  apiKey: string; // Plain text when creating/updating, encrypted in DB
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

export interface UpdateEmailSettingsDto {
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

@Injectable()
export class EmailSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get email settings (singleton pattern)
   * Creates default settings if they don't exist
   */
  async getSettings(): Promise<EmailSettingsResponse> {
    try {
      // Get or create default settings
      let settings = await this.prisma.emailSettings.findFirst();

      if (!settings) {
        // Create default settings with a system user ID
        // Try to find a super admin staff member to use as creator
        const superAdmin = await this.prisma.staff.findFirst({
          where: {
            role: {
              name: 'Super Administrator',
              type: 'System',
            },
            deactivatedAt: null,
          },
          select: { id: true },
        });

        const creatorId = superAdmin?.id || 'system'; // Fallback to 'system' if no super admin found

        settings = await this.prisma.emailSettings.create({
          data: {
            createdBy: creatorId,
            defaultProvider: EmailProviderType.resend,
            securityEmail: 'security@sghs.so',
            brandingCompanyName: 'Stable Ghana Cedis (sGHS)',
            brandingFrontendUrl:
              process.env.FRONTEND_URL || 'https://admin.sghs.so',
          },
        });
      }

      // Get all providers
      const providers = await this.prisma.emailProvider.findMany({
        orderBy: { provider: 'asc' },
      });

      // Decrypt API keys for response (but mask them for security)
      const providerConfigs: EmailProviderConfig[] = providers.map((p) => ({
        id: p.id,
        provider: p.provider,
        apiKey: this.maskApiKey(CryptoUtil.decrypt(p.apiKey)),
        fromEmail: p.fromEmail,
        fromName: p.fromName,
        enabled: p.enabled,
      }));

      return {
        providers: providerConfigs,
        defaultProvider: settings.defaultProvider,
        securityEmail: settings.securityEmail,
        providerAssignment: {
          notifications: settings.providerAssignmentNotifications,
          marketing: settings.providerAssignmentMarketing,
          securityAlerts: settings.providerAssignmentSecurityAlerts,
          systemUpdates: settings.providerAssignmentSystemUpdates,
          transactional: settings.providerAssignmentTransactional,
        },
        branding: {
          frontendUrl: settings.brandingFrontendUrl,
          emailSignature: settings.brandingEmailSignature,
          companyName: settings.brandingCompanyName,
          companyLogo: settings.brandingCompanyLogo,
          primaryColor: settings.brandingPrimaryColor,
          secondaryColor: settings.brandingSecondaryColor,
        },
        preferences: {
          enableNotifications: settings.preferencesEnableNotifications,
          enableMarketing: settings.preferencesEnableMarketing,
          enableSecurityAlerts: settings.preferencesEnableSecurityAlerts,
          enableSystemUpdates: settings.preferencesEnableSystemUpdates,
        },
      };
    } catch (error: any) {
      // If tables don't exist (migration not run), provide helpful error
      if (
        error?.code === 'P2021' ||
        error?.code === '42P01' ||
        error?.message?.includes('does not exist') ||
        error?.message?.includes('relation') ||
        error?.message?.includes('table')
      ) {
        throw new NotFoundException(
          'Email settings tables not found. Please run database migrations: cd shared-database && npx prisma migrate dev',
        );
      }
      throw error;
    }
  }

  /**
   * Update email settings
   */
  async updateSettings(
    data: UpdateEmailSettingsDto,
    staffId: string,
  ): Promise<EmailSettingsResponse> {
    // Get or create settings
    let settings = await this.prisma.emailSettings.findFirst();

    if (!settings) {
      // Create default settings
      settings = await this.prisma.emailSettings.create({
        data: {
          createdBy: staffId,
          defaultProvider: EmailProviderType.resend,
          securityEmail: 'security@sghs.so',
          brandingCompanyName: 'Stable Ghana Cedis (sGHS)',
        },
      });
    }

    // Update providers if provided
    if (data.providers) {
      for (const providerData of data.providers) {
        // Check if API key is masked (contains ...)
        const isMasked = providerData.apiKey.includes('...');

        if (providerData.id) {
          // Update existing provider
          const existing = await this.prisma.emailProvider.findUnique({
            where: { id: providerData.id },
          });

          if (existing) {
            // Only update API key if it's not masked (user provided a new key)
            const updateData: any = {
              provider: providerData.provider,
              fromEmail: providerData.fromEmail,
              fromName: providerData.fromName,
              enabled: providerData.enabled,
            };

            if (!isMasked && providerData.apiKey) {
              // User provided a new API key, encrypt and store it
              updateData.apiKey = CryptoUtil.encrypt(providerData.apiKey);
            }
            // If masked, keep existing encrypted key (don't update apiKey field)

            await this.prisma.emailProvider.update({
              where: { id: providerData.id },
              data: updateData,
            });
          }
        } else {
          // Create new provider - API key must be provided (not masked)
          if (isMasked) {
            throw new Error(
              `Cannot create provider ${providerData.provider}: API key is required (not masked)`,
            );
          }

          await this.prisma.emailProvider.create({
            data: {
              provider: providerData.provider,
              apiKey: CryptoUtil.encrypt(providerData.apiKey),
              fromEmail: providerData.fromEmail,
              fromName: providerData.fromName,
              enabled: providerData.enabled,
              createdBy: staffId,
            },
          });
        }
      }
    }

    // Update settings
    const updateData: any = {};

    if (data.defaultProvider !== undefined) {
      updateData.defaultProvider = data.defaultProvider;
    }

    if (data.securityEmail !== undefined) {
      updateData.securityEmail = data.securityEmail;
    }

    if (data.providerAssignment) {
      if (data.providerAssignment.notifications !== undefined) {
        updateData.providerAssignmentNotifications =
          data.providerAssignment.notifications;
      }
      if (data.providerAssignment.marketing !== undefined) {
        updateData.providerAssignmentMarketing =
          data.providerAssignment.marketing;
      }
      if (data.providerAssignment.securityAlerts !== undefined) {
        updateData.providerAssignmentSecurityAlerts =
          data.providerAssignment.securityAlerts;
      }
      if (data.providerAssignment.systemUpdates !== undefined) {
        updateData.providerAssignmentSystemUpdates =
          data.providerAssignment.systemUpdates;
      }
      if (data.providerAssignment.transactional !== undefined) {
        updateData.providerAssignmentTransactional =
          data.providerAssignment.transactional;
      }
    }

    if (data.branding) {
      if (data.branding.frontendUrl !== undefined) {
        updateData.brandingFrontendUrl = data.branding.frontendUrl;
      }
      if (data.branding.emailSignature !== undefined) {
        updateData.brandingEmailSignature = data.branding.emailSignature;
      }
      if (data.branding.companyName !== undefined) {
        updateData.brandingCompanyName = data.branding.companyName;
      }
      if (data.branding.companyLogo !== undefined) {
        updateData.brandingCompanyLogo = data.branding.companyLogo;
      }
      if (data.branding.primaryColor !== undefined) {
        updateData.brandingPrimaryColor = data.branding.primaryColor;
      }
      if (data.branding.secondaryColor !== undefined) {
        updateData.brandingSecondaryColor = data.branding.secondaryColor;
      }
    }

    if (data.preferences) {
      if (data.preferences.enableNotifications !== undefined) {
        updateData.preferencesEnableNotifications =
          data.preferences.enableNotifications;
      }
      if (data.preferences.enableMarketing !== undefined) {
        updateData.preferencesEnableMarketing =
          data.preferences.enableMarketing;
      }
      if (data.preferences.enableSecurityAlerts !== undefined) {
        updateData.preferencesEnableSecurityAlerts =
          data.preferences.enableSecurityAlerts;
      }
      if (data.preferences.enableSystemUpdates !== undefined) {
        updateData.preferencesEnableSystemUpdates =
          data.preferences.enableSystemUpdates;
      }
    }

    if (Object.keys(updateData).length > 0) {
      await this.prisma.emailSettings.update({
        where: { id: settings.id },
        data: updateData,
      });
    }

    return this.getSettings();
  }

  /**
   * Mask API key for security (show first few chars and last few chars)
   * Returns masked format like "re_12...abcd" or "SG.12...abcd"
   */
  private maskApiKey(apiKey: string): string {
    if (!apiKey || apiKey.length <= 8) {
      return '••••••••';
    }

    // For API keys that start with prefixes like "re_", "SG.", etc.
    // Show prefix + first 4 chars + ... + last 4 chars
    const prefixMatch = apiKey.match(/^([a-zA-Z_]+)/);
    if (prefixMatch && prefixMatch[1].length <= 4) {
      const prefix = prefixMatch[1];
      const remaining = apiKey.substring(prefix.length);
      if (remaining.length > 8) {
        const first = remaining.substring(0, 4);
        const last = remaining.substring(remaining.length - 4);
        return `${prefix}${first}...${last}`;
      }
    }

    // Fallback: show first 4 and last 4
    const prefix = apiKey.substring(0, 4);
    const suffix = apiKey.substring(apiKey.length - 4);
    return `${prefix}...${suffix}`;
  }

  /**
   * Get decrypted API key for a provider (for internal use)
   */
  async getProviderApiKey(provider: EmailProviderType): Promise<string | null> {
    const providerRecord = await this.prisma.emailProvider.findUnique({
      where: { provider },
    });

    if (!providerRecord || !providerRecord.enabled) {
      return null;
    }

    return CryptoUtil.decrypt(providerRecord.apiKey);
  }

  /**
   * Get provider configuration for sending emails
   */
  async getProviderConfig(provider: EmailProviderType): Promise<{
    apiKey: string;
    fromEmail: string;
    fromName: string;
  } | null> {
    const providerRecord = await this.prisma.emailProvider.findUnique({
      where: { provider },
    });

    if (!providerRecord || !providerRecord.enabled) {
      return null;
    }

    return {
      apiKey: CryptoUtil.decrypt(providerRecord.apiKey),
      fromEmail: providerRecord.fromEmail,
      fromName: providerRecord.fromName,
    };
  }
}
