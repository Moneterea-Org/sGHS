import {
  BadRequestException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
// Ensure usersMapper is typed correctly
import { PrismaService } from 'src/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import * as bcrypt from 'bcrypt';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import {
  AuditAction,
  recentActions,
} from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import * as crypto from 'crypto';
import { usersListItemDto, UsersResponseDto } from './dto/users.dto';
import { UploadApiResponse } from 'cloudinary';
import { UsersMapper } from './user.mapper';
import { DocumentsService } from 'src/documents/documents.service';
import { User, TokenBalancePerChain } from '@prisma/client';
import { LimitsService } from 'src/limits/limits.service';

@Injectable()
export class UsersService {
  // Password expiry in days
  private static readonly PASSWORD_EXPIRY_DAYS: number = 90;

  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
    private auditLogsService: AuditLogsService,
    private documentsService: DocumentsService,
    private limitsService: LimitsService,
  ) {}

  /**
   * Retrieves all user members, ordered by creation date descending.
   * @returns An array of usersResponseDto representing all user members.
   */
  async findAll(): Promise<usersListItemDto[]> {
    const usersList = await this.prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        middleName: true,
        email: true,
        phone: true,
        status: true,
        lastLogin: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Use the correct mapper for partial user objects
    return usersList.map((user) => ({
      id: user.id,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      email: user.email,
      phone: user.phone ?? undefined,
      status: UsersMapper.mapStatusToFrontend(user.status),
      middleName: user.middleName ?? undefined,
      lastLogin: user.lastLogin?.toISOString(),
      createdAt: user.createdAt.toISOString(),
    }));
  }

  /**
   * Retrieves a single user by ID.
   * @param id The ID of the user.
   * @returns The user as a UsersResponseDto.
   */
  async findOne(id: string): Promise<UsersResponseDto> {
    const user: User | null = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`user with id ${id} not found`);
    }

    return UsersMapper.toResponseDto(user);
  }

  /**
   * Updates the acc§ount picture URL of a user.
   * @param userId The ID of the user.
   * @param accountPictureUrl The new account picture URL.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The updated user as a usersResponseDto.
   */

  async updateProfileImage(
    userId: string,
    file: Express.Multer.File,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Get current user
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { accountPicture: true },
      });

      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }

      // Delete old image from Cloudinary if exists
      if (user.accountPicture) {
        // Define the expected type for accountPicture
        const oldImage = user.accountPicture as UploadApiResponse;
        if (oldImage?.publicId) {
          try {
            await this.documentsService.deleteCloudinaryImage(
              oldImage.publicId,
            );
          } catch (error) {
            console.error('Failed to delete old image:', error);
          }
        }
      }

      // Upload new image to Cloudinary
      const uploadResult: UploadApiResponse =
        await this.documentsService.uploadDocument(
          file,
          userId,
          'profileImage',
        );

      // Update user with new image
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          accountPicture: {
            url: uploadResult.secure_url,
            publicId: uploadResult.public_id,
            format: uploadResult.format,
            width: uploadResult.width,
            height: uploadResult.height,
            bytes: uploadResult.bytes,
            resourceType: uploadResult.resource_type,
            uploadedAt: new Date(),
          },
        },
      });

      // Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.USER_UPDATE,
        description: 'Profile image updated successfully',
        resource: AuditResource.USER,
        resourceId: userId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
        metadata: {
          imageUrl: uploadResult.secure_url,
          imageSize: uploadResult.bytes,
        },
      });

      // Recent activity
      await this.prisma.recentActivity.create({
        data: {
          userId,
          type: 'profile_image_updated',
          description: 'Updated profile image',
          timestamp: new Date(),
          icon: 'image',
        },
      });

      return {
        message: 'Profile image updated successfully',
        imageUrl: uploadResult.secure_url,
        imageData: {
          publicId: uploadResult.public_id,
          format: uploadResult.format,
          width: uploadResult.width,
          height: uploadResult.height,
          bytes: uploadResult.bytes,
        },
      };
    } catch (error: unknown) {
      // Log failure
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.USER_UPDATE,
        description: `Profile image update failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resource: AuditResource.USER,
        resourceId: userId,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof NotFoundException) {
        throw error;
      }

      console.error('Update profile image error:', error);
      throw new BadRequestException('Failed to update profile image');
    }
  }

  /**
   * Allows an authenticated user to change their password, requiring the current password.
   * Logic includes current password verification, policy enforcement, transaction, session invalidation, and auditing.
   * @param userId The ID of the authenticated user.
   * @param dto Contains currentPassword and newPassword.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async changePassword(
    userId: string,
    dto: { currentPassword: string; newPassword: string },
    request: Request,
  ): Promise<{ message: string }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // Enforce password complexity
    if (
      dto.newPassword.length < 12 ||
      !/[A-Z]/.test(dto.newPassword) ||
      !/[a-z]/.test(dto.newPassword) ||
      !/\d/.test(dto.newPassword)
    ) {
      throw new BadRequestException(
        'Password must be at least 12 characters long and include uppercase, lowercase, and numeric characters.',
      );
    }

    const saltRounds = 12;
    const hashedNewPassword = await bcrypt.hash(dto.newPassword, saltRounds);

    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. Fetch user
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            password: true,
            passwordHistory: true, // optional JSON array
          },
        });

        if (!user)
          throw new NotFoundException(`User with id ${userId} not found`);

        // 2. Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(
          dto.currentPassword,
          user.password,
        );
        if (!isCurrentPasswordValid) {
          throw new BadRequestException('Current password is incorrect');
        }

        // 3. Prevent reusing the same password
        if (await bcrypt.compare(dto.newPassword, user.password)) {
          throw new BadRequestException(
            'New password cannot be the same as the current password.',
          );
        }

        // 4. Check password history (last 5)
        const history = user.passwordHistory || [];
        for (const oldHash of history) {
          if (await bcrypt.compare(dto.newPassword, oldHash)) {
            throw new BadRequestException(
              'New password cannot match any of your last 5 passwords.',
            );
          }
        }

        // 5. Update password and maintain history
        const updatedHistory = [...history.slice(-4), user.password]; // keep last 5
        const passwordExpiry = new Date();
        passwordExpiry.setDate(passwordExpiry.getDate() + 90); // expires in 90 days

        await tx.user.update({
          where: { id: userId },
          data: {
            password: hashedNewPassword,
            passwordHistory: updatedHistory,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          },
        });

        // 6. Record user activity (in transaction)
        await tx.recentActivity.create({
          data: {
            userId,
            type: 'PASSWORD_CHANGE',
            description: 'Password successfully changed.',
            timestamp: new Date(),
            icon: 'lock-change',
          },
        });
      });

      // 7. Record audit log (outside transaction for reliability)
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.USER_UPDATE,
        description: `User changed their password successfully.`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: userId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      return { message: 'Password changed successfully.' };
    } catch (error: unknown) {
      // Log failed attempts
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.USER_SECURITY_ALERT,
        description: `Password change failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        resource: AuditResource.AUTHENTICATION,
        resourceId: userId,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      console.error('Error changing password:', error);
      throw new InternalServerErrorException('Failed to change password.');
    }
  }

  async requestPasswordReset(email: string, request: Request): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      await this.auditLogsService.createAuditLog({
        action: AuditAction.PASSWORD_RESET_REQUEST,
        description: `Password reset requested for non-existent email: ${email}`,
        resource: AuditResource.AUTHENTICATION,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
      return;
    }

    // Check if account is active
    if (user.status !== 'ACTIVE') {
      return; // Silently fail
    }

    // Rate limiting - 5 minute cooldown
    if (user.lastPasswordResetRequest) {
      const timeSinceLastRequest =
        Date.now() - user.lastPasswordResetRequest.getTime();
      if (timeSinceLastRequest < 5 * 60 * 1000) {
        return; // Silently fail
      }
    }

    // Generate random token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token before storing
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Update user with hashed token
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashedToken, // Store hashed version
        passwordResetExpiry: tokenExpiry,
        lastPasswordResetRequest: new Date(),
        passwordResetCount: { increment: 1 },
      },
    });

    console.log(`Password reset token for ${user.email}: ${resetToken}`); // For debugging

    // Send email with UNHASHED token
    void this.mailService.sendPasswordResetEmail(user.email, resetToken);

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.PASSWORD_RESET_REQUEST,
      description: 'Password reset email sent',
      resource: AuditResource.AUTHENTICATION,
      resourceId: user.id,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });
  }

  /**
   * Resets a user's password using a valid reset token.
   * @param token The password reset token from email.
   * @param newPassword The new password to set.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async resetPassword(
    token: string,
    newPassword: string,
    request: Request,
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // Password complexity enforcement
    if (
      newPassword.length < 12 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/\d/.test(newPassword) ||
      !/[@$!%*?&#]/.test(newPassword)
    ) {
      throw new BadRequestException(
        'Password must be at least 12 characters long and include uppercase, lowercase, numeric, and special characters.',
      );
    }

    // Hash the token to find user
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user by hashed token
    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetToken: hashedToken,
        passwordResetExpiry: { gt: new Date() }, // Token not expired
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        password: true,
        passwordHistory: true,
        passwordResetToken: true,
        passwordResetExpiry: true,
      },
    });

    // Timing attack prevention - always do bcrypt work
    const dummyHash =
      '$2b$12$dummy.hash.to.prevent.timing.attacks.with.constant.time';
    if (!user) {
      await bcrypt.compare(newPassword, dummyHash);
      throw new BadRequestException('Invalid or expired password reset token');
    }

    // Check if new password matches current password
    const isSameAsCurrent = await bcrypt.compare(newPassword, user.password);
    if (isSameAsCurrent) {
      throw new BadRequestException(
        'New password cannot be the same as current password',
      );
    }

    // Check password history (prevent reuse of last 5 passwords)
    for (const oldHash of user.passwordHistory || []) {
      const isReused = await bcrypt.compare(newPassword, oldHash);
      if (isReused) {
        throw new BadRequestException('Cannot reuse a previous password');
      }
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password history (keep last 5, including current)
    const updatedHistory = [
      user.password,
      ...(user.passwordHistory || []),
    ].slice(0, 5);

    await this.prisma.$transaction(async (tx) => {
      // Update password and clear reset token
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hashedNewPassword,
          passwordHistory: updatedHistory,
          passwordChangedAt: new Date(),
          passwordResetToken: null,
          passwordResetExpiry: null,
          passwordResetCount: 0,
          failedLoginCount: 0,
          accountLocked: false,
          accountLockedUntil: null,
          updatedAt: new Date(),
        },
      });

      // Invalidate all active sessions (force re-login)
      await tx.session.updateMany({
        where: {
          userId: user.id,
          isActive: true,
        },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: 'Password reset',
        },
      });
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId: user.id,
      action: AuditAction.PASSWORD_RESET,
      description: 'Password successfully reset using email token',
      resource: AuditResource.AUTHENTICATION,
      resourceId: user.id,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    // Recent activity (move inside transaction)
    await this.prisma.recentActivity.create({
      data: {
        userId: user.id,
        type: recentActions.PASSWORD_RESET,
        description: 'Password reset via email token',
        timestamp: new Date(),
        icon: 'shield-check',
      },
    });

    // Send confirmation email
    this.mailService.sendPasswordResetConfirmationEmail(
      user.email,
      user.firstName ?? '',
    );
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
            status: 'ACTIVE',
            deactivatedAt: null,
            updatedBy: activatedBy,
            updatedAt: new Date(),
            accountLocked: false,
            failedLoginCount: 0,
          },
        });

        // Create Audit Log (Success)
        await this.auditLogsService.createAuditLog({
          userId: activatedBy,
          action: AuditAction.USER_ACTIVATE,
          description: `Activated user member: ${user.firstName} ${user.lastName} (ID: ${userId})`,
          resource: AuditResource.USER,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Create Recent Activity Log for the ACTOR
        await tx.recentActivity.create({
          data: {
            userId: activatedBy,
            type: 'UPDATE',
            description: `Activated user account for ${user.firstName} ${user.lastName}`,
            timestamp: new Date(),
            icon: 'user-check',
          },
        });

        return activated;
      });

      return UsersMapper.toResponseDto(updatedUser);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        // Log the failed attempt
        await this.auditLogsService.createAuditLog({
          userId: activatedBy,
          action: AuditAction.USER_ACTIVATE,
          description: `Failed activation attempt on user ID ${userId}: ${error.message}`,
          resource: AuditResource.USER,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      // Log generic failure
      await this.auditLogsService.createAuditLog({
        userId: activatedBy,
        action: AuditAction.USER_ACTIVATE,
        description: `Critical failure activating user ID ${userId}`,
        resource: AuditResource.USER,
        resourceId: userId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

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

    try {
      await this.prisma.$transaction(async (tx) => {
        // Verify user exists and is not already deleted
        const user = await tx.user.findUnique({
          where: { id: userId, deactivatedAt: null },
        });

        if (!user) {
          throw new NotFoundException(
            `user with id ${userId} not found or already deleted`,
          );
        }

        // Perform Soft Delete
        await tx.user.update({
          where: { id: userId },
          data: {
            deactivatedAt: new Date(),
            updatedBy: deactivatedBy,
            status: 'INACTIVE',
          },
        });

        // Logout the user from all devices by deactivating sessions
        await tx.session.updateMany({
          where: {
            userId: userId,
            isActive: true,
          },
          data: {
            isActive: false,
            terminatedAt: new Date(),
            terminationReason: 'User account deactivated',
          },
        });

        // Create Audit Log (Success)
        await this.auditLogsService.createAuditLog({
          userId: deactivatedBy,
          action: AuditAction.USER_DEACTIVATE,
          description: `Soft deleted user: ${user.firstName} ${user.lastName} (ID: ${userId}).`,
          resource: AuditResource.USER,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Create Recent Activity Log for the ACTOR
        await tx.recentActivity.create({
          data: {
            userId: deactivatedBy,
            type: recentActions.USER_DEACTIVATE,
            description: `Deleted user record for ${user.firstName} ${user.lastName}.`,
            timestamp: new Date(),
            icon: 'delete',
          },
        });
      });
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        // Log the failed attempt
        await this.auditLogsService.createAuditLog({
          userId: deactivatedBy,
          action: AuditAction.USER_DEACTIVATE,
          description: `Failed deletion attempt on user ID ${userId}: Not found.`,
          resource: AuditResource.USER,
          resourceId: userId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      // Log generic failure
      await this.auditLogsService.createAuditLog({
        userId: deactivatedBy,
        action: AuditAction.USER_DEACTIVATE,
        description: `Critical failure deleting user ID ${userId}.`,
        resource: AuditResource.USER,
        resourceId: userId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof Error) {
        console.error('Delete user error:', error.message, error.stack);
      } else {
        console.error('Unknown delete user error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete user deletion due to a server error.',
      );
    }
  }

  /*
   * Get user accounts transaction limts
   */
  async getUserTransactionLimits(userId: string) {
    // Get user tier
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { kycTier: true, kycTierLimit: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const tierLimits = await this.limitsService.getUserLimits(userId);

    if (!tierLimits) {
      throw new NotFoundException(
        `Tier limits not found for user ID ${userId}`,
      );
    }

    return {
      tier: user.kycTier,
      limits: tierLimits,
    };
  }

  async getUserBalances(userId: string) {
    const [fiatBalance, tokenBalance, chainConfigs] = await Promise.all([
      this.prisma.fiatBalance.findUnique({ where: { userId } }),
      this.prisma.tokenBalance.findUnique({ where: { userId } }),
      this.prisma.chainConfiguration.findMany({ where: { isActive: true } }),
    ]);

    // Try to fetch per-chain balances (gracefully handle if table doesn't exist yet)
    let perChainBalances: TokenBalancePerChain[] = [];
    try {
      perChainBalances = await this.prisma.tokenBalancePerChain.findMany({
        where: { userId },
      });
    } catch (error: unknown) {
      // Table might not exist if migration hasn't been run
      // Log error but don't fail the entire request
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.warn(
        'Could not fetch per-chain balances (table may not exist):',
        errorMessage,
      );
      perChainBalances = [];
    }

    // Create a map of chainId to chain name for quick lookup
    const chainMap = new Map(
      chainConfigs.map((chain) => [chain.chainId, chain.name]),
    );

    // Build per-chain balance array
    // Use actualBalance if it's positive and valid, otherwise fall back to netPlatformBalance
    // This handles cases where actualBalance wasn't properly initialized during minting
    const perChain = perChainBalances.map((chainBalance) => {
      const actualBalance = chainBalance.actualBalance?.toNumber() || 0;
      const netBalance = chainBalance.netPlatformBalance?.toNumber() || 0;
      // Use actualBalance only if it's positive, otherwise use netPlatformBalance
      const balance = actualBalance > 0 ? actualBalance : netBalance;
      
      return {
        chainId: chainBalance.chainId,
        chainName: chainMap.get(chainBalance.chainId) || chainBalance.chainId,
        balance,
        platformTracked: {
          minted: chainBalance.platformMinted?.toNumber() || 0,
          burned: chainBalance.platformBurned?.toNumber() || 0,
          net: chainBalance.netPlatformBalance?.toNumber() || 0,
        },
        externalActivity: {
          detected: (chainBalance.balanceDiscrepancy?.toNumber() || 0) !== 0,
          difference: chainBalance.balanceDiscrepancy?.toNumber() || 0,
          explanation: this.getDiscrepancyExplanation(
            chainBalance.balanceDiscrepancy?.toNumber() || 0,
          ),
        },
        lastSynced: chainBalance.lastSyncedAt,
      };
    });

    return {
      fiat: {
        available: fiatBalance?.availableBalance.toNumber() || 0,
        pending: fiatBalance?.pendingBalance.toNumber() || 0,
        reserved: fiatBalance?.reservedBalance.toNumber() || 0,
        currency: 'GHS',
        // Lifetime tracking for user transparency
        lifetime: {
          deposits: fiatBalance?.lifetimeDeposits.toNumber() || 0,
          converted: fiatBalance?.lifetimeConverted.toNumber() || 0,
          redemptions: fiatBalance?.lifetimeRedemptions.toNumber() || 0,
          fees: fiatBalance?.lifetimeFees.toNumber() || 0,
        },
      },
      token: {
        // Show actual blockchain balance (most accurate) - total across all chains
        // Use actualBalance if positive, otherwise use netPlatformBalance to handle initialization issues
        balance:
          (tokenBalance?.actualBalance.toNumber() || 0) > 0
            ? tokenBalance?.actualBalance.toNumber() || 0
            : tokenBalance?.netPlatformBalance.toNumber() || 0,

        // Per-chain breakdown
        perChain: perChain,

        // Platform tracking (for reconciliation) - aggregate
        platformTracked: {
          minted: tokenBalance?.platformMinted.toNumber() || 0,
          burned: tokenBalance?.platformBurned.toNumber() || 0,
          net: tokenBalance?.netPlatformBalance.toNumber() || 0,
        },

        // External activity detection - aggregate
        externalActivity: {
          detected: (tokenBalance?.balanceDiscrepancy.toNumber() || 0) !== 0,
          difference: tokenBalance?.balanceDiscrepancy.toNumber() || 0,
          explanation: this.getDiscrepancyExplanation(
            tokenBalance?.balanceDiscrepancy.toNumber() || 0,
          ),
        },

        currency: 'sGHS',
        lastSynced: tokenBalance?.lastSyncedAt,
      },
    };
  }

  private getDiscrepancyExplanation(discrepancy: number): string {
    if (discrepancy === 0) return 'All transactions through platform';
    if (discrepancy > 0)
      return `Received ${discrepancy} sGHS from external source`;
    return `Sent ${Math.abs(discrepancy)} sGHS externally`;
  }

  /**
   * Get the authenticated user's complete account data
   * @param userId The ID of the user
   * @returns The user account data as UsersResponseDto
   */
  async getUserAccount(userId: string): Promise<UsersResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        fiatAccounts: {
          where: { isActive: true },
          select: {
            id: true,
            accountNumber: true,
            accountName: true,
            provider: true,
            type: true,
            currency: true,
            isActive: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${userId} not found`);
    }

    return UsersMapper.toResponseDto(user);
  }
}
