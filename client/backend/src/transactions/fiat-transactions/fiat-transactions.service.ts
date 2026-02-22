import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import {
  Prisma,
  TransactionStatus,
  WithdrawalStatus,
  PaymentMethod,
  RedeemStatus,
} from '@prisma/client';

@Injectable()
export class FiatTransactionService {
  private readonly logger = new Logger(FiatTransactionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /**
   * Initiate a new deposit transaction
   */
  async initiateDeposit(
    userId: string,
    data: {
      fiatAmount: number;
      paymentMethod: PaymentMethod;
      paymentAccountId: string;
      fiatAccountId: string;
      depositReference: string;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx || this.prisma;
    const { ipAddress, userAgent } = { ipAddress: 'N/A', userAgent: 'N/A' };

    try {
      // Check for duplicate reference
      const existingDeposit = await db.depositTransaction.findFirst({
        where: {
          paymentReference: data.depositReference,
          status: {
            in: ['PENDING', 'AWAITING_PAYMENT', 'COMPLETED'],
          },
        },
      });

      if (existingDeposit) {
        throw new BadRequestException(
          `A deposit with reference "${data.depositReference}" already exists. Status: ${existingDeposit.status}`,
        );
      }

      // Fetch required data
      const [fiatAccount, paymentAccount] = await Promise.all([
        db.fiatAccount.findFirst({
          where: { id: data.fiatAccountId, userId, isActive: true },
        }),
        db.paymentAccount.findUnique({
          where: { id: data.paymentAccountId },
        }),
      ]);

      if (!fiatAccount) {
        throw new NotFoundException('Fiat account not found');
      }

      if (!paymentAccount) {
        throw new NotFoundException('Payment account not found');
      }

      // Create deposit transaction
      const createdDeposit = await db.depositTransaction.create({
        data: {
          userId,
          fiatAccountId: data.fiatAccountId,
          fiatAmount: data.fiatAmount,
          fiatCurrency: 'GHS',
          paymentMethod: data.paymentMethod,
          paymentReference: data.depositReference,
          status: 'PENDING',
          metadata: {
            paymentAccountId: data.paymentAccountId,
            paymentProvider: paymentAccount.provider,
            paymentAccountNumber: paymentAccount.accountNumber,
            paymentAccountName: paymentAccount.accountName,
            userFiatAccountId: fiatAccount.id,
            userAccountType: fiatAccount.type,
            userAccountProvider: fiatAccount.provider,
            userAccountNumber: fiatAccount.accountNumber,
            userAccountName: fiatAccount.accountName,
            userProvidedReference: data.depositReference,
            initiatedVia: 'manual',
            submittedAt: new Date().toISOString(),
          },
          description: `Deposit from ${fiatAccount.provider} ${fiatAccount.accountNumber} to ${paymentAccount.provider}`,
        },
      });

      return createdDeposit;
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
            reference: data.depositReference,
          },
        })
        .catch(() => {
          // Ignore audit log errors
        });

      throw error;
    }
  }

  /**
   * Get all fiat transaction history for a user (deposits/withdrawals)
   */
  async getUserTransactionHistory(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      type?: 'DEPOSIT' | 'WITHDRAWAL';
      direction?: 'CREDIT' | 'DEBIT';
      status?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    // Example: fetch all deposit transactions for user
    const where: Prisma.DepositTransactionWhereInput = { userId };
    if (options?.type) {
      if (options.type !== 'DEPOSIT') {
        throw new BadRequestException(
          'Only deposit transactions are supported in this method.',
        );
      }
    }
    if (options?.status) where.status = options.status as TransactionStatus;
    if (options?.startDate) {
      where.createdAt =
        typeof where.createdAt === 'object' && where.createdAt !== null
          ? { ...where.createdAt, gte: options.startDate }
          : { gte: options.startDate };
    }
    if (options?.endDate) {
      where.createdAt =
        typeof where.createdAt === 'object' && where.createdAt !== null
          ? { ...where.createdAt, lte: options.endDate }
          : { lte: options.endDate };
    }
    // Add more filters as needed
    const deposits = await this.prisma.depositTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: options?.offset,
      take: options?.limit,
    });
    return deposits;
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
                ? { status: { equals: options.status as RedeemStatus } }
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
                status: filters.status as RedeemStatus,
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

  // New: Get user's current GHS balance and statistics using only transaction tables
  async getTransactionStats(userId: string) {
    // Compute deposits
    const [depositAgg, depositCount] = await Promise.all([
      this.prisma.depositTransaction.aggregate({
        where: { userId, status: 'COMPLETED' },
        _sum: { fiatAmount: true },
      }),
      this.prisma.depositTransaction.count({
        where: { userId, status: 'COMPLETED' },
      }),
    ]);

    // Compute redemptions
    const [redemptionAgg, redemptionCount] = await Promise.all([
      this.prisma.redeemTransaction.aggregate({
        where: { userId, status: 'COMPLETED' },
        _sum: { fiatAmount: true, cryptoAmount: true, processingFee: true },
      }),
      this.prisma.redeemTransaction.count({
        where: { userId, status: 'COMPLETED' },
      }),
    ]);

    // Compute mints
    const [mintAgg, mintCount] = await Promise.all([
      this.prisma.tokenTransaction.aggregate({
        where: { userId, type: 'MINT', status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      this.prisma.tokenTransaction.count({
        where: { userId, type: 'MINT', status: 'COMPLETED' },
      }),
    ]);

    // Compute available fiat balance: sum of completed deposits minus sum of completed redemptions
    const availableBalance =
      (depositAgg._sum.fiatAmount?.toNumber() || 0) -
      (redemptionAgg._sum.fiatAmount?.toNumber() || 0);

    return {
      deposits: {
        total: depositAgg._sum.fiatAmount?.toNumber() || 0,
        count: depositCount,
      },
      redemptions: {
        total: redemptionAgg._sum.fiatAmount?.toNumber() || 0,
        count: redemptionCount,
        totalTokens: redemptionAgg._sum.cryptoAmount?.toNumber() || 0,
        totalFees: redemptionAgg._sum.processingFee?.toNumber() || 0,
      },
      mints: {
        total: mintAgg._sum.amount?.toNumber() || 0,
        count: mintCount,
      },
      currentBalance: availableBalance,
      currency: 'GHS',
    };
  }

  // New: Get detailed transaction summary using only transaction tables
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

    // Credits: completed deposits in period
    const [creditsAgg, debitsAgg] = await Promise.all([
      this.prisma.depositTransaction.aggregate({
        where: {
          userId,
          status: 'COMPLETED',
          createdAt: { gte: startDate },
        },
        _sum: { fiatAmount: true },
        _count: true,
      }),
      this.prisma.redeemTransaction.aggregate({
        where: {
          userId,
          status: 'COMPLETED',
          createdAt: { gte: startDate },
        },
        _sum: { fiatAmount: true },
        _count: true,
      }),
    ]);

    return {
      period,
      startDate,
      endDate: now,
      credits: {
        total: creditsAgg._sum.fiatAmount?.toNumber() || 0,
        count: creditsAgg._count,
      },
      debits: {
        total: debitsAgg._sum.fiatAmount?.toNumber() || 0,
        count: debitsAgg._count,
      },
      netChange:
        (creditsAgg._sum.fiatAmount?.toNumber() || 0) -
        (debitsAgg._sum.fiatAmount?.toNumber() || 0),
    };
  }
}
