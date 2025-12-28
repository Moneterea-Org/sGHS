import {
  BadRequestException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
// Ensure usersMapper is typed correctly
import { PrismaService } from 'src/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import {
  AuditAction,
  recentActions,
} from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { UsersResponseDto } from './dto/users.dto';
import { UsersMapper } from './client.mapper';
import { DocumentsService } from 'src/documents/documents.service';
import { AccountStatus, User } from '../../prisma/generated';

@Injectable()
export class ClientService {
  // Password expiry in days
  private static readonly PASSWORD_EXPIRY_DAYS: number = 90;

  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
    private auditLogsService: AuditLogsService,
    private documentsService: DocumentsService,
  ) {}

  /**
   * Retrieves all user members, ordered by creation date descending.
   * @returns An array of usersResponseDto representing all user members.
   */
  async findAll() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        status: true,
        kycStatus: true,
        kycTier: true,
        lastLocationCountry: true,
        lastLocationCity: true,
        blacklisted: true,
        riskRating: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
        createdBy: true,
        tokenBalance: {
          select: {
            netPlatformBalance: true,
            lastTransactionAt: true,
          },
        },
        fiatBalance: {
          select: {
            availableBalance: true,
            lastTransactionAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get transaction counts for each user
    const usersWithDetails = await Promise.all(
      users.map(async (user) => {
        const [tokenTxCount, fiatTxCount, flaggedCount] = await Promise.all([
          this.prisma.tokenTransaction.count({
            where: { userId: user.id, status: 'COMPLETED' },
          }),
          this.prisma.fiatLedgerEntry.count({
            where: { userId: user.id, status: 'POSTED' },
          }),
          this.prisma.tokenTransaction.count({
            where: { userId: user.id, status: 'FAILED' },
          }),
        ]);

        // Map verification status
        const verificationStatus =
          user.kycStatus === 'VERIFIED'
            ? 'verified'
            : user.kycStatus === 'PENDING'
              ? 'pending'
              : user.kycStatus === 'REJECTED'
                ? 'rejected'
                : 'unverified';

        // Map risk level
        const riskLevel =
          user.riskRating === 'HIGH'
            ? 'high'
            : user.riskRating === 'MEDIUM'
              ? 'medium'
              : 'low';

        // Calculate AML risk score (0-100)
        const amlRiskScore = user.blacklisted
          ? 85
          : user.riskRating === 'HIGH'
            ? 70
            : user.riskRating === 'MEDIUM'
              ? 40
              : 15;

        return {
          id: user.id,
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email,
          phone: user.phone || '',
          clientType: 'standard',
          verificationStatus,
          kycLevel: user.kycTier || 'TIER_1',
          country: user.lastLocationCountry || 'Ghana',
          city: user.lastLocationCity || '',
          address: '', // Address not stored directly in User model
          tokenDetails: {
            balance:
              user.tokenBalance?.netPlatformBalance
                .toNumber()
                .toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) || '0.00',
            lastTransaction:
              user.tokenBalance?.lastTransactionAt?.toISOString() || null,
            transactionCount: tokenTxCount,
          },
          fiatDetails: {
            balance:
              user.fiatBalance?.availableBalance
                .toNumber()
                .toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) || '0.00',
            lastTransaction:
              user.fiatBalance?.lastTransactionAt?.toISOString() || null,
            transactionCount: fiatTxCount,
          },
          complianceInfo: {
            amlRiskScore,
            riskLevel,
            lastComplianceCheck: user.updatedAt.toISOString(),
            flaggedTransactions: flaggedCount,
          },
          accountStatus: user.status.toLowerCase(),
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
          lastLogin: user.lastLogin?.toISOString() || null,
          createdBy: user.createdBy || 'system',
        };
      }),
    );

    return usersWithDetails;
  }

  /**
   * Retrieves a single user by ID.
   * @param id The ID of the user.
   * @returns The user as a UsersResponseDto.
   */
  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        tokenBalance: {
          select: {
            netPlatformBalance: true,
            platformMinted: true,
            platformBurned: true,
            lastTransactionAt: true,
          },
        },
        fiatBalance: {
          select: {
            availableBalance: true,
            pendingBalance: true,
            lifetimeDeposits: true,
            lifetimeConverted: true,
            lastTransactionAt: true,
          },
        },
        businessProfile: {
          select: {
            id: true,
            businessName: true,
            businessType: true,
            registrationNumber: true,
            kycStatus: true,
          },
        },
        kycTierLimit: {
          select: {
            dailyMint: true,
            monthlyMint: true,
            singleMint: true,
            singleRedemption: true,
            dailyRedemption: true,
            monthlyRedemption: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Get transaction counts
    const [
      tokenTxCount,
      fiatTxCount,
      flaggedCount,
      totalDeposits,
      totalRedemptions,
    ] = await Promise.all([
      this.prisma.tokenTransaction.count({
        where: { userId: id, status: 'COMPLETED' },
      }),
      this.prisma.fiatLedgerEntry.count({
        where: { userId: id, status: 'POSTED' },
      }),
      this.prisma.tokenTransaction.count({
        where: { userId: id, status: 'FAILED' },
      }),
      this.prisma.depositTransaction.count({
        where: { userId: id, status: 'COMPLETED' },
      }),
      this.prisma.redeemTransaction.count({
        where: { userId: id, status: 'COMPLETED' },
      }),
    ]);

    // Map verification status
    const verificationStatus =
      user.kycStatus === 'VERIFIED'
        ? 'verified'
        : user.kycStatus === 'PENDING'
          ? 'pending'
          : user.kycStatus === 'REJECTED'
            ? 'rejected'
            : 'unverified';

    // Map risk level
    const riskLevel =
      user.riskRating === 'HIGH'
        ? 'high'
        : user.riskRating === 'MEDIUM'
          ? 'medium'
          : 'low';

    // Calculate AML risk score
    const amlRiskScore = user.blacklisted
      ? 85
      : user.riskRating === 'HIGH'
        ? 70
        : user.riskRating === 'MEDIUM'
          ? 40
          : 15;

    return {
      id: user.id,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      middleName: user.middleName || '',
      email: user.email,
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth?.toISOString() || null,
      gender: user.gender || '',
      nationality: user.nationality || '',

      clientType: user.type === 'BUSINESS' ? 'business' : 'standard',
      accountType: user.type,

      verificationStatus,
      kycStatus: user.kycStatus,
      kycLevel: user.kycTier || 'TIER_1',
      kycVerifiedAt: user.kycVerifiedAt?.toISOString() || null,
      kycExpiresAt: user.kycExpiresAt?.toISOString() || null,

      country: user.lastLocationCountry || 'Ghana',
      city: user.lastLocationCity || '',
      address: '',

      businessProfile: user.businessProfile
        ? {
            id: user.businessProfile.id,
            businessName: user.businessProfile.businessName,
            businessType: user.businessProfile.businessType,
            registrationNumber: user.businessProfile.registrationNumber,
            kycStatus: user.businessProfile.kycStatus,
          }
        : null,

      tokenDetails: {
        balance:
          user.tokenBalance?.netPlatformBalance
            .toNumber()
            .toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) || '0.00',
        balanceRaw: user.tokenBalance?.netPlatformBalance.toNumber() || 0,
        lifetimeMinted: user.tokenBalance?.platformMinted.toNumber() || 0,
        lifetimeBurned: user.tokenBalance?.platformBurned.toNumber() || 0,
        lastTransaction:
          user.tokenBalance?.lastTransactionAt?.toISOString() || null,
        transactionCount: tokenTxCount,
      },

      fiatDetails: {
        balance:
          user.fiatBalance?.availableBalance
            .toNumber()
            .toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) || '0.00',
        balanceRaw: user.fiatBalance?.availableBalance.toNumber() || 0,
        pendingBalance: user.fiatBalance?.pendingBalance.toNumber() || 0,
        lifetimeDeposits: user.fiatBalance?.lifetimeDeposits.toNumber() || 0,
        lifetimeConverted: user.fiatBalance?.lifetimeConverted.toNumber() || 0,
        lastTransaction:
          user.fiatBalance?.lastTransactionAt?.toISOString() || null,
        transactionCount: fiatTxCount,
      },

      transactionLimits: {
        dailyMint: user.kycTierLimit?.dailyMint.toNumber() || 0,
        monthlyMint: user.kycTierLimit?.monthlyMint.toNumber() || 0,
        singleMint: user.kycTierLimit?.singleMint.toNumber() || 0,

        singleRedemption: user.kycTierLimit?.singleRedemption.toNumber() || 0,
        dailyRedemption: user.kycTierLimit?.dailyRedemption.toNumber() || 0,
        monthlyRedemption: user.kycTierLimit?.monthlyRedemption.toNumber() || 0,
      },

      complianceInfo: {
        amlRiskScore,
        riskLevel,
        riskRating: user.riskRating,
        lastComplianceCheck:
          user.lastRiskAssessment?.toISOString() ||
          user.updatedAt.toISOString(),
        nextRiskReview: user.nextRiskReview?.toISOString() || null,
        flaggedTransactions: flaggedCount,
        isPoliticallyExposed: user.isPoliticallyExposed,
        isPepRelative: user.isPepRelative,
        sanctionsCheckStatus: user.sanctionsCheckStatus,
        lastSanctionsCheck: user.lastSanctionsCheck?.toISOString() || null,
        watchlistMatch: user.watchlistMatch,
      },

      securityInfo: {
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        twoFactorEnabled: user.twoFactorEnabled,
        mfaEnforcedAt: user.mfaEnforcedAt?.toISOString() || null,
        lastMfaVerifiedAt: user.lastMfaVerifiedAt?.toISOString() || null,
        passwordChangedAt: user.passwordChangedAt?.toISOString() || null,
        lastPasswordResetRequest:
          user.lastPasswordResetRequest?.toISOString() || null,
        failedLoginCount: user.failedLoginCount,
        accountLocked: user.accountLocked,
        accountLockedAt: user.accountLockedAt?.toISOString() || null,
        accountLockedUntil: user.accountLockedUntil?.toISOString() || null,
        lastFailedLoginAt: user.lastFailedLoginAt?.toISOString() || null,
      },

      activityStats: {
        totalDeposits,
        totalMints: tokenTxCount,
        totalRedemptions,
        totalLogins: user.totalLogins,
        lifetimeValue: user.lifetimeValue.toNumber(),
        engagementScore: user.engagementScore,
        profileCompleteness: user.profileCompleteness,
      },

      preferences: {
        preferredLanguage: user.preferredLanguage,
        preferredCurrency: user.preferredCurrency,
        timezone: user.timezone || 'Africa/Accra',
        emailNotifications: user.emailNotifications,
        smsNotifications: user.smsNotifications,
        pushNotifications: user.pushNotifications,
        consentToMarketing: user.consentToMarketing,
      },

      accountStatus: user.status.toLowerCase(),
      blacklisted: user.blacklisted,
      blacklistedReason: user.blacklistedReason || null,
      blacklistedAt: user.blacklistedAt?.toISOString() || null,

      referralInfo: {
        referralCode: user.referralCode || null,
        referredBy: user.referredBy || null,
        totalReferrals: user.totalReferrals,
        referralRewardedAt: user.referralRewardedAt?.toISOString() || null,
      },

      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      lastLogin: user.lastLogin?.toISOString() || null,
      lastIpAddress: user.lastIpAddress || null,
      lastUserAgent: user.lastUserAgent || null,
      lastLoginPlatform: user.lastLoginPlatform || null,

      createdBy: user.createdBy,
      updatedBy: user.updatedBy || null,
      deactivatedAt: user.deactivatedAt?.toISOString() || null,
      deactivatedBy: user.deactivatedBy || null,
      deactivationReason: user.deactivationReason || null,
    };
  }

  /**
   * Activates a user member by setting their status to 'Active'.
   * @param userId The ID of the user member to activate.
   * @param activatedBy The ID of the user performing the activation (for auditing).
   * @param req The express request object for IP/User-Agent extraction.
   * @returns The activated user member as a UsersResponseDto.
   */
  async activateUserAccount(
    userId: string,
    activatedBy: string,
    req: Request,
  ): Promise<UsersResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(req);

    try {
      const updatedUser = await this.prisma.$transaction(async (tx) => {
        // Verify user exists
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new NotFoundException(`user with ID ${userId} not found`);
        }

        if (user.status === 'ACTIVE') {
          throw new BadRequestException('user is already active');
        }

        // Activate the user
        const activated = await tx.user.update({
          where: { id: userId },
          data: {
            status: AccountStatus.ACTIVE,
            deactivatedAt: null,
            updatedBy: activatedBy,
            updatedAt: new Date(),
            accountLocked: false,
            failedLoginCount: 0,
          },
        });

        await tx.recentActivity.create({
          data: {
            staffId: activatedBy,
            type: 'UPDATE',
            description: `Activated user account for ${user.firstName} ${user.lastName}`,
            timestamp: new Date(),
            icon: 'user-check',
          },
        });

        return activated;
      });

      // Create Audit Log (Success) - wrap in try-catch
      try {
        await this.auditLogsService.createAuditLog({
          staffId: activatedBy,
          action: AuditAction.CLIENT_ACTIVATE,
          description: `Activated client: ${updatedUser.firstName} ${updatedUser.lastName} (ID: ${userId})`,
          resource: AuditResource.STAFF,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });
      } catch (auditError) {
        console.error('Failed to create audit log:', auditError);
        // Don't throw - audit log failure shouldn't break the main operation
      }

      return UsersMapper.toResponseDto(updatedUser);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        // Log the failed attempt - wrap in try-catch
        try {
          await this.auditLogsService.createAuditLog({
            staffId: activatedBy,
            action: AuditAction.CLIENT_ACTIVATE,
            description: `Failed activation attempt on user ID ${userId}: ${error.message}`,
            resource: AuditResource.STAFF,
            resourceId: userId,
            ipAddress: ipAddress,
            userAgent: userAgent,
            status: AuditStatus.FAILED,
          });
        } catch (auditError) {
          console.error('Failed to create audit log:', auditError);
        }
        throw error;
      }

      // Log generic failure - wrap in try-catch
      try {
        await this.auditLogsService.createAuditLog({
          staffId: activatedBy,
          action: AuditAction.CLIENT_ACTIVATE,
          description: `Critical failure activating user ID ${userId}`,
          resource: AuditResource.STAFF,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
      } catch (auditError) {
        console.error('Failed to create audit log:', auditError);
      }

      if (error instanceof Error) {
        console.error('Activate user error:', error.message, error.stack);
      } else {
        console.error('Unknown activate user error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete user activation due to a server error.',
      );
    }
  }

  /**
   * Soft deletes a user by setting the 'deletedAt' timestamp.
   * This is a critical action requiring auditing and is handled within a transaction.
   * @param userId The ID of the user to delete.
   * @param deactivatedBy The ID of the user performing the deletion (for auditing).
   * @param request The express request object for IP/User-Agent extraction.
   */
  async deactivateUserAccount(
    userId: string,
    deactivatedBy: string,
    request: Request,
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    let user: User | null;

    try {
      // Fetch user before transaction for audit log usage
      user = await this.prisma.user.findUnique({
        where: { id: userId, deactivatedAt: null },
      });

      // Execute transaction
      await this.prisma.$transaction(async (tx) => {
        if (!user) {
          throw new NotFoundException(
            `user with id ${userId} not found or already deleted`,
          );
        }

        await tx.user.update({
          where: { id: userId },
          data: {
            deactivatedAt: new Date(),
            updatedBy: deactivatedBy,
            status: AccountStatus.INACTIVE,
          },
        });

        await tx.session.deleteMany({
          where: { userId: userId },
        });

        // Create Recent Activity inside transaction using tx
        await tx.recentActivity.create({
          data: {
            staffId: deactivatedBy,
            type: recentActions.USER_DEACTIVATE,
            description: `Deleted user record for ${user.firstName} ${user.lastName}.`,
            timestamp: new Date(),
            icon: 'delete',
          },
        });
      });

      // Create audit log AFTER transaction completes
      try {
        await this.auditLogsService.createAuditLog({
          staffId: deactivatedBy,
          action: AuditAction.CLIENT_DEACTIVATE,
          description: `Deactivated client: ${user?.firstName} ${user?.lastName} (ID: ${userId})`,
          resource: AuditResource.STAFF,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });
      } catch (auditError) {
        console.error('Failed to create audit log:', auditError);
        // Don't throw - audit log failure shouldn't break the main operation
      }
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        // Log failed attempt OUTSIDE transaction
        await this.auditLogsService.createAuditLog({
          staffId: deactivatedBy,
          action: AuditAction.CLIENT_DEACTIVATE,
          description: `Failed deletion attempt on user ID ${userId}: Not found.`,
          resource: AuditResource.STAFF,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      if (error instanceof Error) {
        console.error('Delete user error:', error.message, error.stack);
      } else {
        console.error('Unknown delete user error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete user deactivation due to a server error.',
      );
    }
  }
}
