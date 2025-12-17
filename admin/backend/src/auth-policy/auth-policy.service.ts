import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateSecurityPolicyDto } from './dto/update-security-policy.dto';

@Injectable()
export class AuthPolicyService {
  constructor(private prisma: PrismaService) {}

  async getAllSecurityPolicies() {
    return this.prisma.securityPolicy.findMany({
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async resetDefaultPolicies(createdBy: string) {
    // If records do not exist, create them
    const superAdminPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type: 'SUPER_ADMIN' },
    });

    if (!superAdminPolicy) {
      await this.prisma.securityPolicy.create({
        data: {
          type: 'SUPER_ADMIN',
          mfaRequired: false,
          requireHardwareKey: false,
          ipWhitelistEnabled: false,
          allowedIPs: ['127.0.0.1'],
          geoRestrictionEnabled: true,
          allowedCountries: ['GH', 'US', 'GB'],
          blockVPNs: false,
          maxSessionDuration: 1800000,
          idleTimeout: 600000,
          maxConcurrentSessions: 2,
          requireReauthForCritical: true,
          reauthValidityWindow: 300000,
          trustedProxies: ['127.0.0.1'],
          vpnCheckEnabled: false,
          maxFailedLoginAttempts: 5,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 12,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          createdBy,
        },
      });
    } else {
      // update existing to default SUPER_ADMIN policy
      await this.prisma.securityPolicy.update({
        where: { type: 'SUPER_ADMIN' },
        data: {
          type: 'SUPER_ADMIN',
          mfaRequired: false,
          requireHardwareKey: false,
          ipWhitelistEnabled: false,
          allowedIPs: ['127.0.0.1'],
          geoRestrictionEnabled: true,
          allowedCountries: ['GH', 'US', 'GB'],
          blockVPNs: false,
          maxSessionDuration: 1800000,
          idleTimeout: 600000,
          maxConcurrentSessions: 2,
          requireReauthForCritical: true,
          reauthValidityWindow: 300000,
          trustedProxies: ['127.0.0.1'],
          vpnCheckEnabled: false,
          maxFailedLoginAttempts: 5,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 12,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          createdBy,
        },
      });
    }

    // If records do not exist, create them
    const normalStaffPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type: 'NORMAL_STAFF' },
    });

    if (!normalStaffPolicy) {
      await this.prisma.securityPolicy.create({
        data: {
          type: 'NORMAL_STAFF',
          mfaRequired: false,
          businessHoursOnly: false,
          allowedHoursStart: 8,
          allowedHoursEnd: 18,
          allowedDays: [1, 2, 3, 4, 5],
          timezone: 'Africa/Accra',
          maxFailedLoginAttempts: 5,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 8,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          createdBy,
        },
      });
    } else {
      // update existing to default NORMAL_STAFF policy
      await this.prisma.securityPolicy.update({
        where: { type: 'NORMAL_STAFF' },
        data: {
          type: 'NORMAL_STAFF',
          mfaRequired: false,
          businessHoursOnly: false,
          allowedHoursStart: 8,
          allowedHoursEnd: 18,
          allowedDays: [1, 2, 3, 4, 5],
          timezone: 'Africa/Accra',
          maxFailedLoginAttempts: 5,
          accountLockDurationMinutes: 30,
          autoUnlockAfterLockout: true,
          notifyOnAccountLockout: true,
          minPasswordLength: 8,
          passwordExpiryDays: 90,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecialChar: true,
          createdBy,
        },
      });
    }

    return this.getAllSecurityPolicies();
  }

  async getSecurityPolicyByType(type: string) {
    const policy = await this.prisma.securityPolicy.findUnique({
      where: { type },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!policy) {
      throw new NotFoundException(
        `Security policy with type '${type}' not found`,
      );
    }

    return policy;
  }

  async updateSecurityPolicy(
    type: string,
    updateData: UpdateSecurityPolicyDto,
  ) {
    const existingPolicy = await this.prisma.securityPolicy.findUnique({
      where: { type },
    });

    if (!existingPolicy) {
      throw new NotFoundException(
        `Security policy with type '${type}' not found`,
      );
    }

    return this.prisma.securityPolicy.update({
      where: { type },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }
}
