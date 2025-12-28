import { authenticator as otplibAuthenticator } from 'otplib';
import type { Authenticator } from 'otplib/core';

// Explicitly type the authenticator to avoid "error" type issues
const authenticator: Authenticator = otplibAuthenticator;
import {
  encryptTotpSecret,
  generateBackupCodes,
  hashBackupCode,
  decryptTotpSecret,
  verifyBackupCode,
} from './encryption-helpers/mfa';

import { BackupCodeRecord, MFASetupResult, MFAStatus } from 'src/@types/mfa';
import { Prisma, PrismaClient } from '../../prisma/generated';

const prisma = new PrismaClient();

export class MFAService {
  /**
   * Safely parse backup codes from database
   */
  private parseBackupCodes(
    codesJson: Prisma.JsonValue | null,
  ): BackupCodeRecord[] {
    if (!codesJson) return [];
    if (!Array.isArray(codesJson)) return [];

    try {
      // Validate structure with proper type narrowing
      const isValid = codesJson.every(
        (item): boolean =>
          item !== null &&
          typeof item === 'object' &&
          'hash' in item &&
          'salt' in item &&
          'usedAt' in item &&
          typeof item.hash === 'string' &&
          typeof item.salt === 'string' &&
          (item.usedAt === null || typeof item.usedAt === 'string'),
      );

      if (!isValid) return [];

      // Safe cast after validation
      return codesJson as unknown as BackupCodeRecord[];
    } catch {
      return [];
    }
  }

  /**
   * Convert BackupCodeRecord to Prisma-compatible JSON
   */
  private toJsonArray(records: BackupCodeRecord[]): Prisma.InputJsonValue {
    return records.map((record) => ({
      hash: record.hash,
      salt: record.salt,
      usedAt: record.usedAt,
    }));
  }

  /**
   * Enable MFA for a user member
   */
  async enableMFA(userId: string): Promise<MFASetupResult> {
    // Generate TOTP secret
    const secret = authenticator.generateSecret();

    // Get user email for QR code
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Generate QR code URL
    const otpauthUrl = authenticator.keyuri(user.email, 'sGHS', secret);

    // Encrypt the secret
    const { encrypted, iv } = encryptTotpSecret(secret);

    // Generate and hash backup codes
    const plainBackupCodes = generateBackupCodes(10);
    const hashedBackupCodes: BackupCodeRecord[] = plainBackupCodes.map((code) =>
      hashBackupCode(code),
    );

    // Save to database
    await prisma.user.update({
      where: { id: userId },
      data: {
        totpSecretEncrypted: encrypted,
        totpSecretIV: iv,
        // totpSecretKeyVersion: keyVersion,
        totpBackupCodes: this.toJsonArray(hashedBackupCodes),
        twoFactorEnabled: false,
        mfaEnforcedAt: null,
      },
    });

    return {
      secret,
      qrCode: otpauthUrl,
      backupCodes: plainBackupCodes,
    };
  }

  /**
   * Verify TOTP code and complete MFA setup
   */
  async verifyAndEnableMFA(userId: string, token: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        totpSecretEncrypted: true,
        totpSecretIV: true,
        // totpSecretKeyVersion: true,
      },
    });

    if (!user?.totpSecretEncrypted || !user.totpSecretIV) {
      throw new Error('MFA not initialized');
    }

    // Decrypt secret
    const secret = decryptTotpSecret(
      user.totpSecretEncrypted,
      user.totpSecretIV,
    );

    // Verify token (otplib's verify method only takes token and secret)
    const isValid = authenticator.verify({
      token,
      secret,
    });

    if (isValid) {
      // Enable MFA
      await prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorEnabled: true,
          mfaEnforcedAt: new Date(),
          lastMfaVerifiedAt: new Date(),
        },
      });
    }

    return isValid;
  }

  /**
   * Verify TOTP token during login
   */
  async verifyTOTP(userId: string, token: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        totpSecretEncrypted: true,
        totpSecretIV: true,
        totpSecretKeyVersion: true,
      },
    });

    if (
      !user?.twoFactorEnabled ||
      !user.totpSecretEncrypted ||
      !user.totpSecretIV
    ) {
      return false;
    }

    // Decrypt secret
    const secret = decryptTotpSecret(
      user.totpSecretEncrypted,
      user.totpSecretIV,
    );

    // Configure authenticator for time window
    authenticator.options = {
      window: 1, // Allow 1 step (30s) before/after for clock skew
    };

    // Verify token
    const isValid = authenticator.verify({
      token,
      secret,
    });

    if (isValid) {
      // Update last verified timestamp
      await prisma.user.update({
        where: { id: userId },
        data: { lastMfaVerifiedAt: new Date() },
      });
    }

    return isValid;
  }

  /**
   * Verify backup code
   */
  async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { totpBackupCodes: true },
    });

    if (!user?.totpBackupCodes) {
      return false;
    }

    // Parse backup codes safely
    const backupCodes = this.parseBackupCodes(user.totpBackupCodes);

    if (backupCodes.length === 0) {
      return false;
    }

    // Find matching unused code
    let matchIndex = -1;
    for (let i = 0; i < backupCodes.length; i++) {
      const record = backupCodes[i];
      if (!record.usedAt && verifyBackupCode(code, record.hash, record.salt)) {
        matchIndex = i;
        break;
      }
    }

    if (matchIndex === -1) {
      return false;
    }

    // Mark code as used
    backupCodes[matchIndex].usedAt = new Date().toISOString();

    // Save updated codes
    await prisma.user.update({
      where: { id: userId },
      data: {
        totpBackupCodes: this.toJsonArray(backupCodes),
        lastMfaVerifiedAt: new Date(),
      },
    });

    return true;
  }

  /**
   * Get remaining backup codes count
   */
  async getRemainingBackupCodesCount(userId: string): Promise<number> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { totpBackupCodes: true },
    });

    if (!user?.totpBackupCodes) {
      return 0;
    }

    const backupCodes = this.parseBackupCodes(user.totpBackupCodes);
    return backupCodes.filter((code) => !code.usedAt).length;
  }

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorEnabled: true },
    });

    if (!user?.twoFactorEnabled) {
      throw new Error('MFA not enabled');
    }

    // Generate new backup codes
    const plainBackupCodes = generateBackupCodes(10);
    const hashedBackupCodes: BackupCodeRecord[] = plainBackupCodes.map((code) =>
      hashBackupCode(code),
    );

    // Save to database
    await prisma.user.update({
      where: { id: userId },
      data: {
        totpBackupCodes: this.toJsonArray(hashedBackupCodes),
      },
    });

    return plainBackupCodes;
  }

  /**
   * Disable MFA (requires additional verification)
   */
  async disableMFA(userId: string): Promise<void> {
    // Fetch user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('user not found');
    }

    if (!user?.twoFactorEnabled) {
      throw new Error('MFA not enabled');
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        totpSecretEncrypted: null,
        totpSecretIV: null,
        // totpSecretKeyVersion: null,
        totpBackupCodes: Prisma.JsonNull,
        mfaEnforcedAt: null,
      },
    });
  }

  /**
   * Check if MFA is enabled for a user member
   */
  async isMFAEnabled(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorEnabled: true },
    });

    const enabled = user?.twoFactorEnabled || false;

    return enabled;
  }

  /**
   * Verify any MFA method (TOTP or backup code)
   */
  async verifyMFA(userId: string, code: string): Promise<boolean> {
    // Try TOTP first (6 digits)
    if (/^\d{6}$/.test(code)) {
      const totpValid = await this.verifyTOTP(userId, code);
      if (totpValid) return true;
    }

    // Try backup code (8 hex chars)
    if (/^[0-9A-Fa-f]{8}$/.test(code)) {
      const backupValid = await this.verifyBackupCode(userId, code);
      if (backupValid) return true;
    }

    return false;
  }

  /**
   * Get MFA status and details
   */
  async getMFAStatus(userId: string): Promise<MFAStatus> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        mfaEnforcedAt: true,
        lastMfaVerifiedAt: true,
        totpBackupCodes: true,
      },
    });

    if (!user) {
      throw new Error('user not found');
    }

    const backupCodes = this.parseBackupCodes(user.totpBackupCodes);
    const remainingBackupCodes = backupCodes.filter(
      (code) => !code.usedAt,
    ).length;

    return {
      enabled: user.twoFactorEnabled || false,
      enforcedAt: user.mfaEnforcedAt || null,
      lastVerifiedAt: user.lastMfaVerifiedAt || null,
      remainingBackupCodes,
    };
  }
}

// Export singleton instance
export const mfaService = new MFAService();
