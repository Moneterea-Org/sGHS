import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { CryptoUtil } from 'src/utils/crypto.util';

@Injectable()
export class ApiKeyService {
  private readonly MASTER_SECRET: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.MASTER_SECRET =
      this.configService.get<string>('API_KEY_MASTER_SECRET') || '';
    if (!this.MASTER_SECRET) {
      throw new Error('API_KEY_MASTER_SECRET not configured');
    }
  }

  /**
   * Generate API key pair for staff member (called during signup)
   */
  async generateKeyPair(
    staffId: string,
    permissions: string[],
    description?: string,
  ) {
    const publicKey = this.generatePublicKey();
    const secretKey = this.generateSecretKey();

    // Hash for validation
    const secretKeyHash = await bcrypt.hash(secretKey, 12);

    // Encrypt for retrieval
    const secretKeyEncrypted = CryptoUtil.encrypt(secretKey);

    await this.prisma.apiKey.create({
      data: {
        publicKey,
        secretKeyHash, // For validation
        secretKeyEncrypted, // For retrieval
        staffId,
        permissions,
        description,
        isActive: true,
      },
    });

    return {
      publicKey,
      secretKey, // Return plain text ONCE
      message:
        'Store your secret key securely. You will not be able to see it again.',
    };
  }

  /**
   * Generate public key (like pk_test_xxx or pk_live_xxx)
   */
  private generatePublicKey(): string {
    const random = crypto.randomBytes(24).toString('base64url');
    const env = process.env.NODE_ENV === 'production' ? 'live' : 'test';
    return `pk_${env}_${random}`;
  }

  /**
   * Generate secret key (like sk_test_xxx or sk_live_xxx)
   */
  private generateSecretKey(): string {
    const random = crypto.randomBytes(32).toString('base64url');
    const env = process.env.NODE_ENV === 'production' ? 'live' : 'test';
    return `sk_${env}_${random}`;
  }

  /**
   * Validate secret key (used in API key strategy)
   */
  async validateSecretKey(secretKey: string): Promise<{
    staffId: string;
    service: string;
    permissions: string[];
  } | null> {
    // Only accept secret keys
    if (!secretKey.startsWith('sk_')) {
      return null;
    }

    // Get all active API keys (need to check hash against all)
    const apiKeys = await this.prisma.apiKey.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
      select: {
        id: true,
        secretKeyHash: true,
        staffId: true,
        service: true,
        permissions: true,
      },
    });

    // Find matching key by comparing hashes
    for (const key of apiKeys) {
      const isMatch = await bcrypt.compare(secretKey, key.secretKeyHash);

      if (isMatch) {
        // Update last used timestamp
        this.prisma.apiKey
          .update({
            where: { id: key.id },
            data: { lastUsedAt: new Date() },
          })
          .catch(() => {});

        return {
          staffId: key.staffId,
          service: key.service,
          permissions: key.permissions,
        };
      }
    }

    return null;
  }

  /**
   * Get staff's API keys (only show public keys, never secret keys)
   */
  async getStaffApiKeys(staffId: string) {
    return this.prisma.apiKey.findMany({
      where: { staffId },
      select: {
        id: true,
        publicKey: true, // Safe to show
        // secretKey: NEVER include this!
        description: true,
        permissions: true,
        isActive: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Regenerate secret key (if compromised)
   */
  async regenerateSecretKey(apiKeyId: string, staffId: string) {
    // Verify ownership
    const existingKey = await this.prisma.apiKey.findFirst({
      where: { id: apiKeyId, staffId },
    });

    if (!existingKey) {
      throw new Error('API key not found');
    }

    // Generate new secret key
    const newSecretKey = this.generateSecretKey();
    const hashedSecretKey = await bcrypt.hash(newSecretKey, 12);

    // Update in database
    await this.prisma.apiKey.update({
      where: { id: apiKeyId },
      data: {
        secretKeyHash: hashedSecretKey,
        lastUsedAt: null, // Reset usage tracking
      },
    });

    return {
      id: apiKeyId,
      publicKey: existingKey.publicKey,
      secretKey: newSecretKey, // Show ONCE
      message:
        'Secret key regenerated. Store it securely. You will not be able to see it again.',
    };
  }

  /**
   * Revoke API key
   */
  async revokeApiKey(apiKeyId: string, staffId: string) {
    const key = await this.prisma.apiKey.findFirst({
      where: { id: apiKeyId, staffId },
    });

    if (!key) {
      throw new Error('API key not found');
    }

    await this.prisma.apiKey.update({
      where: { id: apiKeyId },
      data: { isActive: false },
    });

    return { message: 'API key revoked successfully' };
  }

  private async logSecurityViolation(keyId: string, suspiciousIp: string) {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'API_KEY_IP_VIOLATION',
          description: `API key used from unauthorized IP: ${suspiciousIp}`,
          resource: 'API_KEY',
          resourceId: keyId,
          ipAddress: suspiciousIp,
          status: 'FAILED',
          severity: 'HIGH',
        },
      });
    } catch (error) {
      console.error('Failed to log security violation:', error);
    }
  }
}
