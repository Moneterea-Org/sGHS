import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import {
  AuditAction,
  recentActions,
} from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import {
  PaymentMethod,
  Prisma,
  FiatLedgerType,
  FiatLedgerStatus,
  WithdrawalStatus,
  TransactionStatus,
} from '@prisma/client';
import { LimitsService } from 'src/limits/limits.service';

@Injectable()
export class FiatTransactionService {
  private readonly logger = new Logger(FiatTransactionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly limitsService: LimitsService,
  ) {}

  /**
   * Initiate manual deposit (user marks as sent)
   */
  async initiateManualDeposit(
    userId: string,
    data: {
      fiatAmount: number;
      fiatAccountId: string;
      paymentMethod: PaymentMethod;
      paymentAccountId: string;
      referenceNumber: string; // REQUIRED: Bank/MoMo reference from their payment
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Validate reference number is provided
      if (!data.referenceNumber || data.referenceNumber.trim().length === 0) {
        throw new BadRequestException(
          'Payment reference number is required. Please provide the transaction reference from your bank/mobile money.',
        );
      }

      // Get user with KYC status
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          transactionLimits: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Check KYC status
      if (user.kycStatus !== 'VERIFIED') {
        throw new BadRequestException(
          'Please complete KYC verification before depositing',
        );
      }

      // Check account status
      if (user.status !== 'ACTIVE') {
        throw new BadRequestException('Account is not active');
      }

      if (user.blacklisted) {
        throw new BadRequestException('Account is blacklisted');
      }

      const userLimits = (await this.limitsService.getUserLimits(userId)) as {
        minimumDeposit: number;
      };

      console.log('User deposit limits:', userLimits);

      if (data.fiatAmount < userLimits.minimumDeposit) {
        throw new BadRequestException(
          `Minimum deposit amount is GHS ${userLimits.minimumDeposit}`,
        );
      }

      // Verify fiat account exists and belongs to user
      const fiatAccount = await this.prisma.fiatAccount.findFirst({
        where: {
          id: data.fiatAccountId,
          userId,
          isActive: true,
        },
      });

      if (!fiatAccount) {
        throw new NotFoundException('Fiat account not found or inactive');
      }

      // Verify payment account (OUR receiving account)
      const paymentAccount = await this.prisma.paymentAccount.findUnique({
        where: { id: data.paymentAccountId },
      });

      if (!paymentAccount || !paymentAccount.isActive) {
        throw new NotFoundException('Payment account not found or inactive');
      }

      // Validate payment method matches
      if (paymentAccount.type !== data.paymentMethod) {
        throw new BadRequestException(
          `Payment method mismatch. Expected ${paymentAccount.type}, got ${data.paymentMethod}`,
        );
      }

      // Check for duplicate reference number (prevent double submission)
      const existingDeposit = await this.prisma.depositTransaction.findFirst({
        where: {
          paymentReference: data.referenceNumber,
          userId,
          status: {
            in: ['PENDING', 'AWAITING_PAYMENT', 'COMPLETED'],
          },
        },
      });

      if (existingDeposit) {
        throw new BadRequestException(
          `A deposit with reference "${data.referenceNumber}" already exists. Status: ${existingDeposit.status}`,
        );
      }

      // Check transaction limits (if applicable)
      // if (user.transactionLimits) {
      //   const limits = user.transactionLimits;

      //   // Check single deposit limit
      //   if (data.fiatAmount > limits.singleMintLimit.toNumber()) {
      //     throw new BadRequestException(
      //       `Amount exceeds single deposit limit of GHS ${limits.singleMintLimit.toNumber()}`,
      //     );
      //   }

      //   // Check daily limit
      //   const todaySpent = limits.dailyMinted.toNumber();
      //   if (todaySpent + data.fiatAmount > limits.dailyMintLimit.toNumber()) {
      //     throw new BadRequestException(
      //       `Amount exceeds daily deposit limit. Available: GHS ${limits.dailyMintLimit.toNumber() - todaySpent}`,
      //     );
      //   }

      //   // Check monthly limit
      //   const monthlySpent = limits.monthlyMinted.toNumber();
      //   if (
      //     monthlySpent + data.fiatAmount >
      //     limits.monthlyMintLimit.toNumber()
      //   ) {
      //     throw new BadRequestException(
      //       `Amount exceeds monthly deposit limit. Available: GHS ${limits.monthlyMintLimit.toNumber() - monthlySpent}`,
      //     );
      //   }
      // }

      // Create deposit transaction (PENDING - awaiting admin confirmation)
      const deposit = await this.prisma.$transaction(async (tx) => {
        // Create deposit
        const createdDeposit = await tx.depositTransaction.create({
          data: {
            userId,
            fiatAccountId: data.fiatAccountId,

            // Amount details
            fiatAmount: data.fiatAmount,
            fiatCurrency: 'GHS',

            // Payment details
            paymentMethod: data.paymentMethod,
            paymentReference: data.referenceNumber, // User's bank/MoMo reference

            // Status: PENDING (waiting for admin to verify in our bank account)
            status: 'PENDING',

            // Metadata
            metadata: {
              // OUR receiving account details
              paymentAccountId: data.paymentAccountId,
              paymentProvider: paymentAccount.provider,
              paymentAccountNumber: paymentAccount.accountNumber,
              paymentAccountName: paymentAccount.accountName,

              // User's sending account details
              userFiatAccountId: fiatAccount.id,
              userAccountType: fiatAccount.type,
              userAccountProvider: fiatAccount.provider,
              userAccountNumber: fiatAccount.accountNumber,
              userAccountName: fiatAccount.accountName,

              // Additional info
              userProvidedReference: data.referenceNumber,
              initiatedVia: 'manual',
              ipAddress,
              userAgent,
              submittedAt: new Date().toISOString(),
            },

            description: `Deposit from ${fiatAccount.provider} ${fiatAccount.accountNumber} to ${paymentAccount.provider}`,
          },
          include: {
            fiatAccount: true,
          },
        });

        // DON'T update balance yet - wait for admin confirmation
        // Just track that there's a pending deposit
        const fiatBalance = await tx.fiatBalance.findUnique({
          where: { userId },
        });

        if (!fiatBalance) {
          // Create FiatBalance if it doesn't exist
          await tx.fiatBalance.create({
            data: {
              userId,
              availableBalance: 0,
              pendingBalance: data.fiatAmount, // Track as pending
              currency: 'GHS',
              balanceVersion: 1,
            },
          });
        } else {
          // Update pending balance
          await tx.fiatBalance.update({
            where: { userId },
            data: {
              pendingBalance: { increment: data.fiatAmount },
              balanceVersion: { increment: 1 },
            },
          });
        }

        return createdDeposit;
      });

      // Non-critical operations outside transaction
      await this.auditLogsService
        .createAuditLog({
          userId,
          action: AuditAction.FIAT_DEPOSIT_INITIATED,
          description: `Deposit submitted: GHS ${data.fiatAmount} (Ref: ${data.referenceNumber})`,
          resource: AuditResource.FIAT_DEPOSIT,
          resourceId: deposit.id,
          ipAddress,
          userAgent,
          status: AuditStatus.SUCCESS,
          metadata: {
            amount: data.fiatAmount,
            currency: 'GHS',
            depositId: deposit.id,
            paymentMethod: data.paymentMethod,
            paymentReference: data.referenceNumber,
            fromAccount: `${fiatAccount.provider} - ${fiatAccount.accountNumber}`,
            toAccount: `${paymentAccount.provider} - ${paymentAccount.accountNumber}`,
          },
        })
        .catch((error) => {
          this.logger.error('Failed to create audit log:', error);
        });

      await this.prisma.recentActivity
        .create({
          data: {
            userId,
            type: recentActions.FIAT_DEPOSIT_INITIATED,
            description: `Deposit submitted: GHS ${data.fiatAmount} - pending verification`,
            icon: 'Clock',
          },
        })
        .catch((error) => {
          this.logger.error('Failed to create recent activity:', error);
        });

      this.logger.log(
        `Deposit submitted: ${deposit.id} for user ${userId} - Amount: GHS ${data.fiatAmount}, Ref: ${data.referenceNumber}`,
      );

      // Return success message
      return {
        depositId: deposit.id,
        amount: data.fiatAmount,
        currency: 'GHS',
        status: 'PENDING',
        reference: deposit.paymentReference,

        // Confirmation message
        message:
          'Deposit submitted successfully! We will verify your payment and credit your account within 1-24 hours.',

        // Details
        details: {
          yourAccount: {
            provider: fiatAccount.provider,
            accountNumber: fiatAccount.accountNumber,
            accountName: fiatAccount.accountName,
          },
          ourAccount: {
            provider: paymentAccount.provider,
            accountNumber: paymentAccount.accountNumber,
            accountName: paymentAccount.accountName,
          },
          paymentReference: data.referenceNumber,
        },

        // What happens next
        nextSteps: [
          'Our team will verify the payment in our account',
          'You will receive a notification once verified',
          'Your GHS balance will be credited after verification',
          'Verification typically takes 1-24 hours',
        ],

        // Timestamps
        submittedAt: deposit.createdAt,
      };
    } catch (error) {
      this.logger.error('Deposit submission failed:', error);

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService
        .createAuditLog({
          userId,
          action: AuditAction.FIAT_DEPOSIT_INITIATED,
          description: `Deposit submission failed: ${errorMessage}`,
          resource: AuditResource.FIAT_DEPOSIT,
          ipAddress,
          userAgent,
          status: AuditStatus.FAILED,
          metadata: {
            error: errorMessage,
            amount: data.fiatAmount,
            reference: data.referenceNumber,
          },
        })
        .catch(() => {
          // Ignore audit log errors
        });

      throw error;
    }
  }

  /**
   * Get user deposit transactions
   */
  async getUserDepositsTransactions(
    userId: string,
    status?: TransactionStatus,
  ) {
    const where: Prisma.DepositTransactionWhereInput = { userId };

    if (status) {
      where.status = status;
    }

    const [deposits, total] = await Promise.all([
      this.prisma.depositTransaction.findMany({
        where,
        include: {
          fiatAccount: {
            select: {
              id: true,
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.depositTransaction.count({ where }),
    ]);

    return {
      deposits: deposits.map((deposit) => ({
        id: deposit.id,
        amount: deposit.fiatAmount.toNumber(),
        currency: deposit.fiatCurrency,
        status: deposit.status,
        paymentMethod: deposit.paymentMethod,
        reference: deposit.paymentReference,

        // Account details
        account: deposit.fiatAccount
          ? {
              id: deposit.fiatAccount.id,
              type: deposit.fiatAccount.type,
              provider: deposit.fiatAccount.provider,
              accountNumber: deposit.fiatAccount.accountNumber,
              accountName: deposit.fiatAccount.accountName,
            }
          : null,

        // Description
        description: deposit.description,

        // Timestamps
        createdAt: deposit.createdAt,
        completedAt: deposit.completedAt,

        // Metadata (if needed)
        metadata: deposit.metadata,
      })),
      total,
    };
  }

  /**
   * Get user's current GHS balance
   */
  async getBalance(userId: string, businessProfileId?: string) {
    const whereClause = businessProfileId ? { businessProfileId } : { userId };

    const fiatBalance = await this.prisma.fiatBalance.findUnique({
      where: whereClause,
    });

    if (!fiatBalance) {
      return {
        availableBalance: 0,
        pendingBalance: 0,
        reservedBalance: 0,
        currency: 'GHS',
        lifetimeDeposits: 0,
        lifetimeWithdrawals: 0,
        lifetimeFees: 0,
      };
    }

    return {
      availableBalance: fiatBalance.availableBalance.toNumber(),
      pendingBalance: fiatBalance.pendingBalance.toNumber(),
      reservedBalance: fiatBalance.reservedBalance.toNumber(),
      currency: fiatBalance.currency,
      lifetimeDeposits: fiatBalance.lifetimeDeposits.toNumber(),
      lifetimeRedemptions: fiatBalance.lifetimeRedemptions.toNumber(),
      lifetimeFees: fiatBalance.lifetimeFees.toNumber(),
      lastTransactionAt: fiatBalance.lastTransactionAt,
    };
  }

  /**
   * Get transaction history for a specific fiat account
   * Shows deposits/withdrawals related to this bank/momo account
   */
  async getAccountTransactionHistory(
    fiatAccountId: string,
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      type?: 'DEPOSIT' | 'WITHDRAWAL';
      status?: TransactionStatus | WithdrawalStatus;
    },
  ) {
    // Verify ownership
    const fiatAccount = await this.prisma.fiatAccount.findFirst({
      where: {
        id: fiatAccountId,
        userId,
      },
    });

    if (!fiatAccount) {
      throw new NotFoundException('Fiat account not found');
    }

    // Get deposits and withdrawals for this account
    const deposits =
      options?.type === 'WITHDRAWAL'
        ? []
        : await this.prisma.depositTransaction.findMany({
            where: {
              fiatAccountId,
              userId,
              ...(options?.status
                ? {
                    status:
                      options.status as Prisma.DepositTransactionWhereInput['status'],
                  }
                : {}),
            },
            orderBy: { createdAt: 'desc' },
            take: options?.limit || 50,
            skip: options?.offset || 0,
          });

    const redemptions =
      options?.type === 'DEPOSIT'
        ? []
        : await this.prisma.redeemTransaction.findMany({
            where: {
              fiatAccountId,
              userId,
              ...(typeof options?.status === 'string'
                ? { status: options.status as WithdrawalStatus }
                : {}),
            },
            orderBy: { createdAt: 'desc' },
            take: options?.limit || 50,
            skip: options?.offset || 0,
          });

    // Combine and sort by date
    const allTransactions = [
      ...deposits.map((d) => ({
        id: d.id,
        type: 'DEPOSIT' as const,
        amount: d.fiatAmount.toNumber(),
        currency: d.fiatCurrency,
        status: d.status,
        paymentMethod: d.paymentMethod,
        reference: d.paymentReference,
        description: d.description,
        createdAt: d.createdAt,
        completedAt: d.completedAt,
      })),
      ...redemptions.map((w) => ({
        id: w.id,
        type: 'REDEMPTION' as const,
        amount: w.fiatAmount.toNumber(),
        currency: w.fiatCurrency,
        status: w.status,
        reference: w.payoutReference,
        description: w.description,
        createdAt: w.createdAt,
        completedAt: w.completedAt,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const total = allTransactions.length;

    return {
      transactions: allTransactions.slice(
        options?.offset || 0,
        (options?.offset || 0) + (options?.limit || 50),
      ),
      pagination: {
        total,
        limit: options?.limit || 50,
        offset: options?.offset || 0,
        hasMore: (options?.offset || 0) + (options?.limit || 50) < total,
      },
    };
  }

  /**
   * Get ALL transactions for a user (complete GHS transaction history)
   * This queries the FiatLedgerEntry table - the source of truth
   */
  async getUserTransactionHistory(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      type?: FiatLedgerType;
      direction?: 'CREDIT' | 'DEBIT';
      status?: FiatLedgerStatus;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    // Build where clause
    const where: Prisma.FiatLedgerEntryWhereInput = { userId };

    if (options?.type) {
      where.type = options.type;
    }

    if (options?.direction) {
      where.direction = options.direction;
    }

    if (options?.status) {
      where.status = options.status;
    }

    if (options?.startDate || options?.endDate) {
      where.createdAt = {};
      if (options.startDate) {
        where.createdAt.gte = options.startDate;
      }
      if (options.endDate) {
        where.createdAt.lte = options.endDate;
      }
    }

    const [transactions, total] = await Promise.all([
      this.prisma.fiatLedgerEntry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: options?.limit || 50,
        skip: options?.offset || 0,
      }),
      this.prisma.fiatLedgerEntry.count({ where }),
    ]);

    return {
      transactions: transactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount.toNumber(),
        currency: tx.currency,
        direction: tx.direction,
        balanceBefore: tx.balanceBefore.toNumber(),
        balanceAfter: tx.balanceAfter.toNumber(),
        description: tx.description,
        status: tx.status,
        referenceType: tx.referenceType,
        referenceId: tx.referenceId,
        createdAt: tx.createdAt,
        metadata: tx.metadata,
      })),
      pagination: {
        total,
        limit: options?.limit || 50,
        offset: options?.offset || 0,
        hasMore: (options?.offset || 0) + (options?.limit || 50) < total,
      },
    };
  }

  /**
   * Get transaction statistics for a user
   */
  async getTransactionStats(userId: string) {
    // Get from FiatBalance (already aggregated)
    const fiatBalance = await this.prisma.fiatBalance.findUnique({
      where: { userId },
    });

    if (!fiatBalance) {
      return {
        deposits: { total: 0, count: 0 },
        withdrawals: { total: 0, count: 0 },
        fees: { total: 0, count: 0 },
        currentBalance: 0,
      };
    }

    // Count transactions by type
    const [depositCount, redemptionCount, feeCount] = await Promise.all([
      this.prisma.fiatLedgerEntry.count({
        where: {
          userId,
          type: FiatLedgerType.DEPOSIT,
          status: 'POSTED',
        },
      }),
      this.prisma.fiatLedgerEntry.count({
        where: {
          userId,
          type: FiatLedgerType.REDEMPTION,
          status: 'POSTED',
        },
      }),
      this.prisma.fiatLedgerEntry.count({
        where: {
          userId,
          type: FiatLedgerType.FEE,
          status: 'POSTED',
        },
      }),
    ]);

    return {
      deposits: {
        total: fiatBalance.lifetimeDeposits.toNumber(),
        count: depositCount,
      },
      redemptions: {
        total: fiatBalance.lifetimeRedemptions.toNumber(),
        count: redemptionCount,
      },
      fees: {
        total: fiatBalance.lifetimeFees.toNumber(),
        count: feeCount,
      },
      currentBalance: fiatBalance.availableBalance.toNumber(),
      pendingBalance: fiatBalance.pendingBalance.toNumber(),
    };
  }

  async getAllTransactionStats(userId: string) {
    // Get balances
    const [fiatBalance, tokenBalance] = await Promise.all([
      this.prisma.fiatBalance.findUnique({ where: { userId } }),
      this.prisma.tokenBalance.findUnique({ where: { userId } }),
    ]);

    // Count transaction types in parallel
    const [depositCount, depositTotal, mintCount, redeemCount, redeemTotal] =
      await Promise.all([
        // Deposit count
        this.prisma.depositTransaction.count({
          where: {
            userId,
            status: 'COMPLETED',
          },
        }),

        // Deposit total
        this.prisma.depositTransaction.aggregate({
          where: {
            userId,
            status: 'COMPLETED',
          },
          _sum: {
            fiatAmount: true,
          },
        }),

        // Mint count
        this.prisma.tokenTransaction.count({
          where: {
            userId,
            type: 'MINT',
            status: 'COMPLETED',
          },
        }),

        // Redeem count
        this.prisma.redeemTransaction.count({
          where: {
            userId,
            status: 'COMPLETED',
          },
        }),

        // Redeem total
        this.prisma.redeemTransaction.aggregate({
          where: {
            userId,
            status: 'COMPLETED',
          },
          _sum: {
            cryptoAmount: true,
            fiatAmount: true,
            processingFee: true,
          },
        }),
      ]);

    return {
      fiat: {
        currentBalance: fiatBalance?.availableBalance.toNumber() || 0,
        pendingBalance: fiatBalance?.pendingBalance.toNumber() || 0,
        lifetimeDeposits: fiatBalance?.lifetimeDeposits.toNumber() || 0,
        lifetimeConverted: fiatBalance?.lifetimeConverted.toNumber() || 0,
        currency: 'GHS',
      },

      token: {
        currentBalance: tokenBalance?.netPlatformBalance.toNumber() || 0,
        lifetimeMinted: tokenBalance?.platformMinted.toNumber() || 0,
        lifetimeBurned: tokenBalance?.platformBurned.toNumber() || 0,
        currency: 'sGHS',
      },

      deposits: {
        count: depositCount,
        total: depositTotal._sum.fiatAmount?.toNumber() || 0,
        currency: 'GHS',
      },

      mints: {
        count: mintCount,
        total: fiatBalance?.lifetimeConverted.toNumber() || 0,
        currency: 'sGHS',
      },

      redemptions: {
        count: redeemCount,
        totalTokens: redeemTotal._sum.cryptoAmount?.toNumber() || 0,
        totalFiat: redeemTotal._sum.fiatAmount?.toNumber() || 0,
        totalFees: redeemTotal._sum.processingFee?.toNumber() || 0,
        tokenCurrency: 'sGHS',
        fiatCurrency: 'GHS',
      },

      summary: {
        totalTransactions: depositCount + mintCount + redeemCount,
        netFiatFlow:
          (depositTotal._sum.fiatAmount?.toNumber() || 0) -
          (redeemTotal._sum.fiatAmount?.toNumber() || 0),
        netTokenFlow:
          (tokenBalance?.platformMinted.toNumber() || 0) -
          (tokenBalance?.platformBurned.toNumber() || 0),
      },
    };
  }

  async getAllTransactions(
    userId: string,
    filters: {
      limit?: number;
      offset?: number;
      type?: string;
      status?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;

    // Build date filter
    const dateFilter = {
      ...(filters.startDate && { gte: filters.startDate }),
      ...(filters.endDate && { lte: filters.endDate }),
    };

    const hasDateFilter = Object.keys(dateFilter).length > 0;

    // Fetch all transaction types in parallel
    const [deposits, tokenTxsRaw, redemptionsRaw] = await Promise.all([
      // Deposits
      !filters.type || filters.type === 'DEPOSIT' || filters.type === 'ALL'
        ? this.prisma.depositTransaction.findMany({
            where: {
              userId,
              ...(filters.status && {
                status: filters.status as TransactionStatus,
              }),
              ...(hasDateFilter && { createdAt: dateFilter }),
            },
            orderBy: { createdAt: 'desc' },
            include: {
              fiatAccount: {
                select: {
                  provider: true,
                  accountNumber: true,
                  accountName: true,
                  type: true,
                },
              },
            },
          })
        : [],

      // Token Transactions (Mints)
      !filters.type || filters.type === 'MINT' || filters.type === 'ALL'
        ? this.prisma.tokenTransaction.findMany({
            where: {
              userId,
              type: 'MINT',
              ...(filters.status && {
                status: filters.status as TransactionStatus,
              }),
              ...(hasDateFilter && { createdAt: dateFilter }),
            },
            orderBy: { createdAt: 'desc' },
            include: {
              wallet: {
                select: {
                  address: true,
                },
              },
            },
          })
        : [],

      // Redemptions
      !filters.type || filters.type === 'REDEEM' || filters.type === 'ALL'
        ? this.prisma.redeemTransaction.findMany({
            where: {
              userId,
              ...(filters.status && {
                status: filters.status as WithdrawalStatus,
              }),
              ...(hasDateFilter && { createdAt: dateFilter }),
            },
            orderBy: { createdAt: 'desc' },
            include: {
              wallet: {
                select: {
                  address: true,
                },
              },
              fiatAccount: {
                select: {
                  provider: true,
                  accountNumber: true,
                  accountName: true,
                  type: true,
                },
              },
            },
          })
        : [],
    ]);

    type RedemptionTransactionType = {
      id: string;
      cryptoAmount: { toNumber: () => number };
      fiatAmount: { toNumber: () => number };
      fiatCurrency: string;
      status: string;
      description?: string | null;
      userTxHash?: string | null;
      createdAt: Date;
      completedAt?: Date | null;
      wallet?: {
        address: string;
      } | null;
      fiatAccount?: {
        provider: string;
        accountNumber: string;
        accountName: string;
        type: string;
      } | null;
      burnTxHash?: string | null;
      chainId?: string | null;
      payoutReference?: string | null;
      processingFee: { toNumber: () => number };
    };

    const redemptions = redemptionsRaw as RedemptionTransactionType[];

    // Type annotation for tokenTxs
    type TokenTransactionType = {
      id: string;
      amount: string;
      currency: string;
      status: string;
      description?: string | null;
      reference?: string | null;
      createdAt: Date;
      confirmedAt?: Date | null;
      wallet?: {
        address: string;
      } | null;
      txHash?: string | null;
      chainId?: string | null;
      blockNumber?: number | null;
    };

    const tokenTxs = tokenTxsRaw as TokenTransactionType[];

    // Normalize all transactions to common format
    const depositsTyped = deposits as Array<{
      id: string;
      fiatAmount: { toNumber: () => number };
      fiatCurrency: string;
      status: string;
      description?: string | null;
      paymentReference?: string | null;
      createdAt: Date;
      processedAt?: Date | null;
      fiatAccount?: {
        provider: string;
        accountNumber: string;
        accountName: string;
        type: string;
      } | null;
      paymentMethod: PaymentMethod;
    }>;

    const allTransactions = [
      ...depositsTyped.map((d) => ({
        id: d.id,
        type: 'DEPOSIT' as const,
        amount: d.fiatAmount.toNumber(),
        currency: d.fiatCurrency,
        status: d.status,
        description: d.description || '',
        reference: d.paymentReference || '',
        createdAt: d.createdAt,
        processedAt: d.processedAt || null,
        metadata: {
          fiatAccount: d.fiatAccount || null,
          paymentMethod: d.paymentMethod,
        },
      })),

      ...tokenTxs.map((t) => ({
        id: t.id,
        type: 'MINT' as const,
        amount: parseFloat(t.amount),
        currency: t.currency,
        status: t.status,
        description: t.description || '',
        reference: t.reference || '',
        createdAt: t.createdAt,
        processedAt: t.confirmedAt || null,
        metadata: {
          wallet: t.wallet || null,
          txHash: t.txHash || '',
          chainId: t.chainId || '',
          blockNumber: t.blockNumber || null,
        },
      })),

      ...redemptions.map((r) => ({
        id: r.id,
        type: 'REDEEM' as const,
        amount: r.cryptoAmount.toNumber(),
        currency: 'sGHS',
        fiatAmount: r.fiatAmount.toNumber(),
        fiatCurrency: r.fiatCurrency,
        status: r.status,
        description: r.description || '',
        reference: r.userTxHash || '',
        createdAt: r.createdAt,
        processedAt: r.completedAt || null,
        metadata: {
          wallet: r.wallet || null,
          fiatAccount: r.fiatAccount || null,
          userTxHash: r.userTxHash || '',
          burnTxHash: r.burnTxHash || '',
          chainId: r.chainId || '',
          payoutReference: r.payoutReference || '',
          processingFee: r.processingFee.toNumber(),
        },
      })),
    ];

    // Sort by date descending
    allTransactions.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    // Apply pagination
    const paginatedTransactions = allTransactions.slice(offset, offset + limit);

    return {
      transactions: paginatedTransactions,
      total: allTransactions.length,
      limit,
      offset,
      summary: {
        deposits: deposits.length,
        mints: tokenTxs.length,
        redemptions: redemptions.length,
      },
    };
  }

  /**
   * Cancel a pending deposit transaction
   */
  async cancelDeposit(
    depositId: string,
    userId: string,
    request: Request,
    reason?: string,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const deposit = await this.prisma.depositTransaction.findFirst({
      where: {
        id: depositId,
        userId,
      },
    });

    if (!deposit) {
      throw new NotFoundException('Deposit transaction not found');
    }

    if (deposit.status !== 'AWAITING_PAYMENT' && deposit.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot cancel deposit with status ${deposit.status}`,
      );
    }

    // Update deposit status
    const existingMetadata =
      typeof deposit.metadata === 'object' && deposit.metadata !== null
        ? (deposit.metadata as Record<string, unknown>)
        : {};

    await this.prisma.depositTransaction.update({
      where: { id: depositId },
      data: {
        status: 'CANCELLED',
        failedAt: new Date(),
        metadata: {
          ...existingMetadata,
          cancellationReason: reason,
          cancelledAt: new Date(),
          cancelledBy: userId,
        } as Prisma.InputJsonValue,
      },
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.DEPOSIT_CANCELLED,
      description: `Deposit cancelled: ${reason || 'User request'}`,
      resource: AuditResource.FIAT_DEPOSIT,
      resourceId: depositId,
      status: AuditStatus.SUCCESS,
      ipAddress: ipAddress || 'N/A',
      userAgent: userAgent || 'N/A',
      metadata: {
        amount: deposit.fiatAmount.toNumber(),
        reason,
      },
    });

    // Recent activity
    await this.prisma.recentActivity.create({
      data: {
        userId,
        type: 'DEPOSIT_CANCELLED',
        description: `Deposit of GHS ${deposit.fiatAmount.toNumber()} cancelled`,
        icon: 'XCircle',
      },
    });

    this.logger.log(`Deposit cancelled: ${depositId} by user ${userId}`);

    return {
      message: 'Deposit cancelled successfully',
      depositId,
    };
  }

  /**
   * Get detailed transaction summary
   */
  async getTransactionSummary(
    userId: string,
    period: 'day' | 'week' | 'month' | 'year' = 'month',
  ) {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }

    const [credits, debits] = await Promise.all([
      this.prisma.fiatLedgerEntry.aggregate({
        where: {
          userId,
          direction: 'CREDIT',
          status: 'POSTED',
          createdAt: { gte: startDate },
        },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.fiatLedgerEntry.aggregate({
        where: {
          userId,
          direction: 'DEBIT',
          status: 'POSTED',
          createdAt: { gte: startDate },
        },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      period,
      startDate,
      endDate: now,
      credits: {
        total: credits._sum.amount?.toNumber() || 0,
        count: credits._count,
      },
      debits: {
        total: debits._sum.amount?.toNumber() || 0,
        count: debits._count,
      },
      netChange:
        (credits._sum.amount?.toNumber() || 0) -
        (debits._sum.amount?.toNumber() || 0),
    };
  }
}
