import { authenticator } from 'otplib';
import {
  encryptTotpSecret,
  generateBackupCodes,
  hashBackupCode,
  decryptTotpSecret,
  verifyBackupCode,
} from './encryption-helpers/mfa';
import { BackupCodeRecord, MFASetupResult, MFAStatus } from 'src/@types/mfa';
import {
  NORMAL_STAFF_SECURITY_POLICY,
  SUPER_ADMIN_SECURITY_POLICY,
} from 'src/auth/policies/sucurity-policies';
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
   * Enable MFA for a staff member
   */
  async enableMFA(staffId: string): Promise<MFASetupResult> {
    // Generate TOTP secret (32 characters = 160 bits for better compatibility)
    const secret = authenticator.generateSecret(32);

    // Get staff email for QR code
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!staff) {
      throw new Error('Staff not found');
    }

    // Generate QR code URL
    const otpauthUrl = authenticator.keyuri(staff.email, 'sGHS', secret);

    // Encrypt the secret
    const { encrypted, iv, keyVersion } = encryptTotpSecret(secret);

    // Generate and hash backup codes
    const plainBackupCodes = generateBackupCodes(10);
    const hashedBackupCodes: BackupCodeRecord[] = plainBackupCodes.map((code) =>
      hashBackupCode(code),
    );

    // Save to database
    await prisma.staff.update({
      where: { id: staffId },
      data: {
        totpSecretEncrypted: encrypted,
        totpSecretIV: iv,
        totpSecretKeyVersion: keyVersion,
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
  async verifyAndEnableMFA(staffId: string, token: string): Promise<boolean> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        totpSecretEncrypted: true,
        totpSecretIV: true,
        totpSecretKeyVersion: true,
      },
    });

    if (!staff?.totpSecretEncrypted || !staff.totpSecretIV) {
      throw new Error('MFA not initialized');
    }

    // Decrypt secret
    const secret = decryptTotpSecret(
      staff.totpSecretEncrypted,
      staff.totpSecretIV,
    );

    // Verify token (otplib's verify method only takes token and secret)
    const isValid = authenticator.verify({
      token,
      secret,
    });

    if (isValid) {
      // Enable MFA
      await prisma.staff.update({
        where: { id: staffId },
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
  async verifyTOTP(staffId: string, token: string): Promise<boolean> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        twoFactorEnabled: true,
        totpSecretEncrypted: true,
        totpSecretIV: true,
        totpSecretKeyVersion: true,
      },
    });

    if (
      !staff?.twoFactorEnabled ||
      !staff.totpSecretEncrypted ||
      !staff.totpSecretIV
    ) {
      return false;
    }

    // Decrypt secret
    const secret = decryptTotpSecret(
      staff.totpSecretEncrypted,
      staff.totpSecretIV,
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
      await prisma.staff.update({
        where: { id: staffId },
        data: { lastMfaVerifiedAt: new Date() },
      });
    }

    return isValid;
  }

  /**
   * Verify backup code
   */
  async verifyBackupCode(staffId: string, code: string): Promise<boolean> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { totpBackupCodes: true },
    });

    if (!staff?.totpBackupCodes) {
      return false;
    }

    // Parse backup codes safely
    const backupCodes = this.parseBackupCodes(staff.totpBackupCodes);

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
    await prisma.staff.update({
      where: { id: staffId },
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
  async getRemainingBackupCodesCount(staffId: string): Promise<number> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { totpBackupCodes: true },
    });

    if (!staff?.totpBackupCodes) {
      return 0;
    }

    const backupCodes = this.parseBackupCodes(staff.totpBackupCodes);
    return backupCodes.filter((code) => !code.usedAt).length;
  }

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(staffId: string): Promise<string[]> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { twoFactorEnabled: true },
    });

    if (!staff?.twoFactorEnabled) {
      throw new Error('MFA not enabled');
    }

    // Generate new backup codes
    const plainBackupCodes = generateBackupCodes(10);
    const hashedBackupCodes: BackupCodeRecord[] = plainBackupCodes.map((code) =>
      hashBackupCode(code),
    );

    // Save to database
    await prisma.staff.update({
      where: { id: staffId },
      data: {
        totpBackupCodes: this.toJsonArray(hashedBackupCodes),
      },
    });

    return plainBackupCodes;
  }

  /**
   * Disable MFA (requires additional verification)
   */
  async disableMFA(staffId: string): Promise<void> {
    // Fetch staff
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!staff || !staff.role || !staff.role.type) {
      throw new Error('Staff not found');
    }

    if (!staff?.twoFactorEnabled) {
      throw new Error('MFA not enabled');
    }

    const isSuperAdmin =
      staff.status === 'ACTIVE' &&
      staff.role?.type === 'System' &&
      staff.role?.name === 'Super Administrator';

    // Additional checks (e.g., ensure not required by policy)
    if (isSuperAdmin) {
      if (SUPER_ADMIN_SECURITY_POLICY.mfaRequired) {
        throw new Error(
          'Cannot disable MFA for Super Administrator as per security policy.',
        );
      }
    } else {
      if (NORMAL_STAFF_SECURITY_POLICY.mfaRequired) {
        throw new Error(
          'Cannot disable MFA as per security policy for your role.',
        );
      }
    }

    await prisma.staff.update({
      where: { id: staffId },
      data: {
        twoFactorEnabled: false,
        totpSecretEncrypted: null,
        totpSecretIV: null,
        totpSecretKeyVersion: null,
        totpBackupCodes: Prisma.JsonNull,
        mfaEnforcedAt: null,
      },
    });
  }

  /**
   * Check if MFA is enabled for a staff member
   */
  async isMFAEnabled(staffId: string): Promise<boolean> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { twoFactorEnabled: true },
    });

    const enabled = staff?.twoFactorEnabled || false;

    return enabled;
  }

  /**
   * Verify any MFA method (TOTP or backup code)
   */
  async verifyMFA(staffId: string, code: string): Promise<boolean> {
    // Try TOTP first (6 digits)
    if (/^\d{6}$/.test(code)) {
      const totpValid = await this.verifyTOTP(staffId, code);
      if (totpValid) return true;
    }

    // Try backup code (8 hex chars)
    if (/^[0-9A-Fa-f]{8}$/.test(code)) {
      const backupValid = await this.verifyBackupCode(staffId, code);
      if (backupValid) return true;
    }

    return false;
  }

  /**
   * Get MFA status and details
   */
  async getMFAStatus(staffId: string): Promise<MFAStatus> {
    const staff = await prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        twoFactorEnabled: true,
        mfaEnforcedAt: true,
        lastMfaVerifiedAt: true,
        totpBackupCodes: true,
      },
    });

    if (!staff) {
      throw new Error('Staff not found');
    }

    const backupCodes = this.parseBackupCodes(staff.totpBackupCodes);
    const remainingBackupCodes = backupCodes.filter(
      (code) => !code.usedAt,
    ).length;

    return {
      enabled: staff.twoFactorEnabled,
      enforcedAt: staff.mfaEnforcedAt,
      lastVerifiedAt: staff.lastMfaVerifiedAt,
      remainingBackupCodes,
    };
  }
}

// Export singleton instance
export const mfaService = new MFAService();
