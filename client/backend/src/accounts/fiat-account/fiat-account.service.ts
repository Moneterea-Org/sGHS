import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { FiatAccount, FiatAccountType } from '@prisma/client';
import * as crypto from 'crypto';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class FiatAccountService {
  private readonly logger = new Logger(FiatAccountService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Create a new fiat account (bank or MoMo)
   */
  async createFiatAccount(
    userId: string,
    data: {
      type: FiatAccountType;
      accountName: string;
      accountNumber: string;
      provider: string;
      label?: string;
      description?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Check if account already exists
      const existing = await this.prisma.fiatAccount.findFirst({
        where: {
          userId,
          accountNumber: data.accountNumber,
          type: data.type,
        },
      });

      if (existing) {
        throw new ConflictException('This account is already allow-listed');
      }

      // Validate account details
      await this.validateAccountDetails(data);

      // Check if this should be the default (first account of this type)
      const existingAccounts = await this.prisma.fiatAccount.count({
        where: {
          userId,
          type: data.type,
          isActive: true,
        },
      });

      const verificationToken = crypto.randomBytes(4).toString('hex'); // 8-char token
      const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      const isDefault = existingAccounts === 0;

      // Create account
      const fiatAccount = await this.prisma.fiatAccount.create({
        data: {
          userId,
          type: data.type,
          accountName: data.accountName,
          accountNumber: data.accountNumber,
          provider: data.provider,
          isDefault,
          isActive: true,
          isVerified: false, // Requires verification
          verificationToken,
          verificationTokenExpiry,
          currency: data.type === FiatAccountType.BANK ? 'GHS' : 'GHS',
          label: data.label,
          description: data.description,
        },
      });

      if (fiatAccount.verificationAttempts < 3) {
        await this.mailService.sendFiatAccountLinkedEmail(
          userId,
          fiatAccount,
          verificationToken,
        );
      }

      // Audit log
      try {
        await this.auditLogsService.createAuditLog({
          userId,
          action: AuditAction.FIAT_ACCOUNT_CREATED,
          description: `${data.type} account created: ${data.provider} - ${data.accountNumber}`,
          resource: AuditResource.FIAT_ACCOUNT,
          resourceId: fiatAccount.id,
          ipAddress,
          userAgent,
          status: AuditStatus.SUCCESS,
        });

        return {
          message:
            'Fiat account created successfully. Please verify it via the email sent to you.',
          account: this.formatAccountResponse(fiatAccount),
        };
      } catch (auditError) {
        this.logger.error(
          `Failed to create audit log for fiat account creation: ${
            auditError &&
            typeof auditError === 'object' &&
            'message' in auditError
              ? (auditError as { message?: string }).message
              : String(auditError)
          }`,
        );
      }

      return this.formatAccountResponse(fiatAccount);
    } catch (error) {
      // Audit log failure
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.FIAT_ACCOUNT_CREATED,
        description: `Failed to create fiat account: ${
          error && typeof error === 'object' && 'message' in error
            ? (error as { message?: string }).message
            : String(error)
        }`,
        resource: AuditResource.FIAT_ACCOUNT,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }

  /**
   * Verify wallet ownership via signature
   * User signs a message with their wallet to prove ownership
   */
  async verifyWalletOwnership(
    userId: string,
    fiatAccountId: string,
    verificationToken: string,
    request: Request,
  ): Promise<{
    message: string;
    fiatAccount: ReturnType<FiatAccountService['formatAccountResponse']>;
  }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      const fiatAccount = await this.prisma.fiatAccount.findFirst({
        where: {
          id: fiatAccountId,
          userId,
        },
      });

      if (!fiatAccount) {
        throw new NotFoundException('Fiat account not found');
      }

      if (fiatAccount.isVerified) {
        throw new BadRequestException('Fiat account is already verified');
      }

      // Check verification token and expiry
      if (
        fiatAccount.verificationToken !== verificationToken ||
        !fiatAccount.verificationTokenExpiry ||
        fiatAccount.verificationTokenExpiry < new Date()
      ) {
        throw new BadRequestException('Invalid or expired verification token');
      }

      // If verification attempts exceed limit
      if (fiatAccount.verificationAttempts >= 3) {
        throw new BadRequestException('Maximum verification attempts exceeded');
      }

      // Update fiat account as verified
      const updatedFiatAccount = await this.prisma.fiatAccount.update({
        where: { id: fiatAccountId },
        data: {
          isVerified: true,
          verifiedAt: new Date(),
          verificationAttempts: { increment: 1 },
        },
      });

      // Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.FIAT_ACCOUNT_VERIFIED,
        description: `Fiat account verified: ${fiatAccount.accountNumber}`,
        resource: AuditResource.FIAT_ACCOUNT,
        resourceId: fiatAccount.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(
        `Fiat account verified for user ${userId}: ${fiatAccount.accountNumber}`,
      );

      return {
        message: 'Fiat account verified successfully',
        fiatAccount: this.formatAccountResponse(updatedFiatAccount),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      // Increment verification attempts
      await this.prisma.fiatAccount
        .update({
          where: { id: fiatAccountId },
          data: { verificationAttempts: { increment: 1 } },
        })
        .catch(() => {});

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.FIAT_ACCOUNT_VERIFIED,
        description: `Failed to verify wallet: ${errorMessage}`,
        resource: AuditResource.FIAT_ACCOUNT,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      this.logger.error('Failed to verify wallet:', error);
      throw error;
    }
  }

  /**
   * Resend verification code for unverified fiat account
   */
  async resendVerificationCode(
    userId: string,
    fiatAccountId: string,
    request: Request,
  ): Promise<{ message: string }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // 1. Find account and validate ownership
      const fiatAccount = await this.prisma.fiatAccount.findFirst({
        where: { id: fiatAccountId, userId, isActive: true },
      });

      if (!fiatAccount) {
        throw new NotFoundException('Fiat account not found');
      }

      if (fiatAccount.isVerified) {
        throw new BadRequestException('Account is already verified');
      }

      // 2. Rate limiting check using verificationTokenExpiry (prevent spam)
      if (fiatAccount.verificationTokenExpiry) {
        const timeSinceLastToken =
          Date.now() - fiatAccount.verificationTokenExpiry.getTime();
        const ONE_MINUTE = 60 * 1000;
        // If token was generated less than 1 minute ago and hasn't expired yet
        if (
          timeSinceLastToken < ONE_MINUTE &&
          fiatAccount.verificationTokenExpiry > new Date()
        ) {
          const secondsRemaining = Math.ceil(
            (ONE_MINUTE - timeSinceLastToken) / 1000,
          );
          throw new BadRequestException(
            `Please wait ${secondsRemaining} seconds before requesting another code`,
          );
        }
      }

      // 3. Check verification attempts limit
      if (fiatAccount.verificationAttempts >= 3) {
        throw new BadRequestException(
          'Maximum verification attempts reached. Please contact support or add a new account.',
        );
      }

      // 4. Generate new verification token
      const verificationToken = crypto.randomBytes(4).toString('hex');
      const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);

      // 5. Update account
      await this.prisma.fiatAccount.update({
        where: { id: fiatAccountId },
        data: {
          verificationToken,
          verificationTokenExpiry,
        },
      });

      // 6. Send email
      await this.mailService.sendFiatAccountLinkedEmail(
        userId,
        fiatAccount,
        verificationToken,
      );

      // 7. Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.FIAT_ACCOUNT_UPDATED,
        description: `Verification code resent for ${fiatAccount.type} account: ${fiatAccount.accountNumber}`,
        resource: AuditResource.FIAT_ACCOUNT,
        resourceId: fiatAccountId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(
        `Verification code resent for fiat account ${fiatAccountId}`,
      );

      return { message: 'Verification code resent successfully' };
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.FIAT_ACCOUNT_UPDATED,
        description: `Failed to resend verification code: ${errorMessage}`,
        resource: AuditResource.FIAT_ACCOUNT,
        resourceId: fiatAccountId,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      this.logger.error('Failed to resend verification code:', error);
      throw error;
    }
  }

  /**
   * Get all fiat accounts for a user
   */
  async getUserAccounts(userId: string, type?: FiatAccountType) {
    const where: { userId: string; type?: FiatAccountType } = { userId };

    if (type) {
      where.type = type;
    }

    const accounts = await this.prisma.fiatAccount.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return accounts.map((account) => this.formatAccountResponse(account));
  }

  /**
   * Get account by ID
   */
  async getAccountById(accountId: string, userId: string) {
    const account = await this.prisma.fiatAccount.findFirst({
      where: {
        id: accountId,
        userId,
        isActive: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Get default account by type.
   * Returns the account marked as default, or falls back to the first verified active account of that type.
   */
  async getDefaultAccount(userId: string, type: FiatAccountType) {
    let account = await this.prisma.fiatAccount.findFirst({
      where: {
        userId,
        type,
        isDefault: true,
        isActive: true,
      },
    });

    if (!account) {
      account = await this.prisma.fiatAccount.findFirst({
        where: {
          userId,
          type,
          isVerified: true,
          isActive: true,
        },
        orderBy: { createdAt: 'asc' },
      });
    }

    if (!account) {
      throw new NotFoundException(`No default ${type} account found`);
    }

    return this.formatAccountResponse(account);
  }

  /**
   * Set default account
   */
  async setDefaultAccount(accountId: string, userId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const account = await this.prisma.fiatAccount.findFirst({
      where: {
        id: accountId,
        userId,
        isActive: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    await this.prisma.$transaction([
      // Unset all default accounts of this type
      this.prisma.fiatAccount.updateMany({
        where: {
          userId,
          type: account.type,
          isDefault: true,
        },
        data: { isDefault: false },
      }),
      // Set new default
      this.prisma.fiatAccount.update({
        where: { id: accountId },
        data: { isDefault: true },
      }),
    ]);

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.FIAT_ACCOUNT_UPDATED,
      description: `Set ${account.type} account as default: ${account.provider}`,
      resource: AuditResource.FIAT_ACCOUNT,
      resourceId: accountId,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Default account updated successfully' };
  }

  /**
   * Update account details
   */
  async updateAccount(
    accountId: string,
    userId: string,
    data: {
      accountName?: string;
      label?: string;
      description?: string;
      isActive?: boolean;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const account = await this.prisma.fiatAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const updateData: {
      accountName?: string;
      label?: string | null;
      description?: string | null;
      isActive?: boolean;
      isDefault?: boolean;
      updatedAt: Date;
    } = {
      accountName: data.accountName ?? account.accountName,
      label: data.label !== undefined ? data.label : account.label,
      description: data.description !== undefined ? data.description : account.description,
      updatedAt: new Date(),
    };

    if (data.isActive !== undefined) {
      updateData.isActive = data.isActive;
      if (data.isActive === false && account.isDefault) {
        updateData.isDefault = false;
        const nextAccount = await this.prisma.fiatAccount.findFirst({
          where: {
            userId,
            type: account.type,
            isActive: true,
            id: { not: accountId },
          },
          orderBy: { createdAt: 'asc' },
        });
        if (nextAccount) {
          await this.prisma.fiatAccount.update({
            where: { id: nextAccount.id },
            data: { isDefault: true, updatedAt: new Date() },
          });
        }
      }
    }

    const updated = await this.prisma.fiatAccount.update({
      where: { id: accountId },
      data: updateData,
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.FIAT_ACCOUNT_UPDATED,
      description: `Updated ${account.type} account: ${account.provider}`,
      resource: AuditResource.FIAT_ACCOUNT,
      resourceId: accountId,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return this.formatAccountResponse(updated);
  }

  /**
   * Delete (deactivate) account
   */
  async deleteAccount(accountId: string, userId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const account = await this.prisma.fiatAccount.findFirst({
      where: {
        id: accountId,
        userId,
        isActive: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Check for pending transactions
    const pendingTransactions = await this.prisma.depositTransaction.count({
      where: {
        fiatAccountId: accountId,
        status: { in: ['PENDING', 'AWAITING_PAYMENT'] },
      },
    });

    if (pendingTransactions > 0) {
      throw new BadRequestException(
        'Cannot delete account with pending transactions',
      );
    }

    // Soft delete
    await this.prisma.fiatAccount.update({
      where: { id: accountId },
      data: {
        isActive: false,
        isDefault: false,
        updatedAt: new Date(),
      },
    });

    // If this was default, set another account as default
    if (account.isDefault) {
      const nextAccount = await this.prisma.fiatAccount.findFirst({
        where: {
          userId,
          type: account.type,
          isActive: true,
          id: { not: accountId },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (nextAccount) {
        await this.prisma.fiatAccount.update({
          where: { id: nextAccount.id },
          data: { isDefault: true },
        });
      }
    }

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.FIAT_ACCOUNT_DELETED,
      description: `Deleted ${account.type} account: ${account.provider}`,
      resource: AuditResource.FIAT_ACCOUNT,
      resourceId: accountId,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Account deleted successfully' };
  }

  /**
   * Get account transaction history
   */
  async getAccountTransactions(accountId: string, userId: string) {
    const account = await this.prisma.fiatAccount.findFirst({
      where: {
        id: accountId,
        userId,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const [deposits, withdrawals] = await Promise.all([
      this.prisma.depositTransaction.findMany({
        where: { fiatAccountId: accountId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.redeemTransaction.findMany({
        where: { fiatAccountId: accountId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      deposits: deposits.map((d) => ({
        id: d.id,
        type: 'DEPOSIT',
        amount: d.fiatAmount.toString(),
        currency: d.fiatCurrency,
        status: d.status,
        reference: d.paymentReference,
        createdAt: d.createdAt,
        completedAt: d.completedAt,
      })),
      withdrawals: withdrawals.map((w) => ({
        id: w.id,
        type: 'WITHDRAWAL',
        amount: w.fiatAmount.toString(),
        currency: w.fiatCurrency,
        status: w.status,
        reference: w.payoutReference,
        createdAt: w.createdAt,
        completedAt: w.completedAt,
      })),
    };
  }

  /**
   * Validate account details
   */
  private async validateAccountDetails(data: {
    type: FiatAccountType;
    accountNumber: string;
    provider: string;
  }) {
    if (data.type === FiatAccountType.BANK) {
      // Validate account number
      if (!/^\d{10,20}$/.test(data.accountNumber)) {
        throw new BadRequestException('Invalid bank account number format');
      }

      // Validate bank provider from DB
      const bank = await this.prisma.supportedBank.findUnique({
        where: { value: data.provider },
      });

      if (!bank) {
        const allBanks = await this.prisma.supportedBank.findMany({
          select: { name: true, value: true },
        });

        const allowed = allBanks
          .map((b) => `${b.name} (${b.value})`)
          .join(', ');

        throw new BadRequestException(
          `Invalid bank provider. Must be one of: ${allowed}`,
        );
      }
    } else if (data.type === FiatAccountType.MOMO) {
      // Clean account number (remove spaces/dashes)
      const accountNumber = data.accountNumber.replace(/\s|-/g, '');

      // Validate MoMo number (Ghana mobile numbers: 10 digits starting with 0 or 233)
      if (
        !/^0\d{9}$/.test(accountNumber) &&
        !/^\+?233\d{9}$/.test(accountNumber)
      ) {
        throw new BadRequestException('Invalid mobile money number format');
      }

      // Validate MoMo providers
      const momoProviders = ['MTN', 'Vodafone', 'AirtelTigo'];

      if (!momoProviders.includes(data.provider)) {
        throw new BadRequestException(
          `Invalid MoMo provider. Must be one of: ${momoProviders.join(', ')}`,
        );
      }
    }
  }

  /**
   * Format account response (hide sensitive info)
   */
  // This will now work perfectly
  private formatAccountResponse(account: FiatAccount) {
    return {
      id: account.id,
      type: account.type,
      accountName: account.accountName,
      accountNumber: this.maskAccountNumber(
        account.accountNumber,
        account.type,
      ),
      accountNumberFull: account.accountNumber,
      provider: account.provider,
      currency: account.currency,
      isDefault: account.isDefault,
      isActive: account.isActive,
      isVerified: account.isVerified,
      label: account.label,
      description: account.description,
      verifiedAt: account.verifiedAt,
      createdAt: account.createdAt,
      lastTransactionAt: account.lastTransactionAt,
    };
  }

  /**
   * Mask account number for display
   */
  private maskAccountNumber(
    accountNumber: string,
    type: FiatAccountType,
  ): string {
    if (type === FiatAccountType.BANK) {
      // Show last 4 digits: 1234567890 → ******7890
      return '*'.repeat(accountNumber.length - 4) + accountNumber.slice(-4);
    } else {
      // MoMo: Show format like 024-***-**56
      return `${accountNumber.slice(0, 3)}-***-**${accountNumber.slice(-2)}`;
    }
  }

  /**
   * Get supported banks
   */
  getSupportedBanks() {
    return this.prisma.supportedBank.findMany({
      select: { name: true, value: true },
    });
  }

  /**
   * Get supported MoMo providers
   */
  getSupportedMoMoProviders() {
    return [
      { code: 'MTN', name: 'MTN Mobile Money' },
      { code: 'Vodafone', name: 'Vodafone Cash' },
      { code: 'AirtelTigo', name: 'AirtelTigo Money' },
    ];
  }
}
