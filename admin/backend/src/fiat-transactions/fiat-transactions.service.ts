import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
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
import { Prisma, TransactionStatus } from '@prisma/client';

@Injectable()
export class AdminFiatTransactionService {
  private readonly logger = new Logger(AdminFiatTransactionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // ==========================================
  // ADMIN: DEPOSIT MANAGEMENT
  // ==========================================

  /**
   * [ADMIN] Get all pending deposits
   */
  async getPendingDeposits(options?: {
    limit?: number;
    offset?: number;
    userId?: string;
  }) {
    const where: Prisma.DepositTransactionWhereInput = {
      status: 'PENDING',
    };

    if (options?.userId) {
      where.userId = options.userId;
    }

    const [deposits, total] = await Promise.all([
      this.prisma.depositTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: options?.limit || 50,
        skip: options?.offset || 0,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          fiatAccount: {
            select: {
              accountName: true,
              accountNumber: true,
              provider: true,
              type: true,
            },
          },
        },
      }),
      this.prisma.depositTransaction.count({ where }),
    ]);

    return {
      deposits: deposits.map((d) => ({
        id: d.id,
        user: {
          id: d.user.id,
          email: d.user.email,
          name: `${d.user.firstName || ''} ${d.user.lastName || ''}`.trim(),
          phone: d.user.phone,
        },
        amount: d.fiatAmount.toNumber(),
        currency: d.fiatCurrency,
        paymentMethod: d.paymentMethod,
        paymentReference: d.paymentReference,
        fiatAccount: d.fiatAccount,
        status: d.status,
        createdAt: d.createdAt,
        metadata: d.metadata,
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
   * [ADMIN] Get all completed deposits
   */
  async getCompletedDeposits(options?: {
    limit?: number;
    offset?: number;
    userId?: string;
  }) {
    const where: Prisma.DepositTransactionWhereInput = {
      status: 'COMPLETED',
    };

    if (options?.userId) {
      where.userId = options.userId;
    }

    const [deposits, total] = await Promise.all([
      this.prisma.depositTransaction.findMany({
        where,
        orderBy: { completedAt: 'desc' },
        take: options?.limit || 50,
        skip: options?.offset || 0,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          fiatAccount: {
            select: {
              accountName: true,
              accountNumber: true,
              provider: true,
              type: true,
            },
          },
        },
      }),
      this.prisma.depositTransaction.count({ where }),
    ]);

    return {
      deposits: deposits.map((d) => ({
        id: d.id,
        user: {
          id: d.user.id,
          email: d.user.email,
          name: `${d.user.firstName || ''} ${d.user.lastName || ''}`.trim(),
          phone: d.user.phone,
        },
        amount: d.fiatAmount.toNumber(),
        currency: d.fiatCurrency,
        paymentMethod: d.paymentMethod,
        paymentReference: d.paymentReference,
        fiatAccount: d.fiatAccount,
        status: d.status,
        createdAt: d.createdAt,
        completedAt: d.completedAt,
        metadata: d.metadata,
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
   * Confirm manual deposit
   * This credits the user's GHS balance
   */
  async confirmManualDeposit(
    depositId: string,
    staffId: string,
    data: {
      actualAmountReceived?: number;
      transactionDate?: Date;
      bankReference?: string;
      notes?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // ==========================================
    // Step 1: Get deposit (outside transaction)
    // ==========================================
    const deposit = await this.prisma.depositTransaction.findUnique({
      where: { id: depositId },
      include: {
        user: true,
        fiatAccount: true,
      },
    });

    if (!deposit) {
      throw new NotFoundException('Deposit not found');
    }

    // Only allow confirmation of PENDING deposits
    if (deposit.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot confirm deposit with status: ${deposit.status}. Only PENDING deposits can be confirmed.`,
      );
    }

    const amountToCredit =
      data.actualAmountReceived || deposit.fiatAmount.toNumber(); // The amount to credit to user's balance
    const requestedAmount = deposit.fiatAmount.toNumber(); // The amount originally requested by user

    // Validate actual amount is not more than requested (with small tolerance)
    // This is to prevent over-crediting due to admin error
    if (amountToCredit > requestedAmount * 1.01) {
      throw new BadRequestException(
        `Actual amount (${amountToCredit}) cannot be more than requested amount (${requestedAmount})`,
      );
    }

    // ==========================================
    // Step 2: Execute CRITICAL transaction with timeout
    // ==========================================
    const result = await this.prisma.$transaction(
      async (tx) => {
        // Get FiatBalance (must exist since it was created during deposit initiation)
        const fiatBalance = await tx.fiatBalance.findUnique({
          where: { userId: deposit.userId },
        });

        if (!fiatBalance) {
          throw new Error('FiatBalance not found - data inconsistency');
        }

        const availableBalanceBefore = fiatBalance.availableBalance.toNumber();
        const pendingBalanceBefore = fiatBalance.pendingBalance.toNumber();

        const availableBalanceAfter = availableBalanceBefore + amountToCredit;
        const pendingBalanceAfter = pendingBalanceBefore - requestedAmount;

        // KEY: Move from pending → available
        const updated = await tx.fiatBalance.updateMany({
          where: {
            userId: deposit.userId,
            balanceVersion: fiatBalance.balanceVersion,
          },
          data: {
            // Add to available balance
            availableBalance: { increment: amountToCredit },

            // Remove from pending balance
            pendingBalance: { decrement: requestedAmount },

            // Track lifetime deposits
            lifetimeDeposits: { increment: amountToCredit },

            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        if (updated.count === 0) {
          throw new ConflictException('Balance update conflict - please retry');
        }

        // Refetch updated balance
        const updatedBalance = await tx.fiatBalance.findUnique({
          where: { userId: deposit.userId },
        });

        // Create ledger entry (SOURCE OF TRUTH)
        const ledgerEntry = await tx.fiatLedgerEntry.create({
          data: {
            fiatBalanceId: fiatBalance.id,
            userId: deposit.userId,
            type: 'DEPOSIT',
            amount: amountToCredit,
            currency: 'GHS',
            direction: 'CREDIT',
            balanceBefore: availableBalanceBefore,
            balanceAfter: availableBalanceAfter,
            referenceType: 'DepositTransaction',
            referenceId: deposit.id,
            description: `Deposit confirmed: GHS ${amountToCredit} via ${deposit.paymentMethod}`,
            metadata: {
              // User's bank reference
              userPaymentReference: deposit.paymentReference,

              // Our bank reference (if different)
              ourBankReference: data.bankReference,

              // Amounts
              requestedAmount,
              actualAmountReceived: amountToCredit,
              amountDifference: amountToCredit - requestedAmount,

              // Transaction details
              transactionDate: data.transactionDate,
              paymentMethod: deposit.paymentMethod,

              // User's account
              fromAccount: {
                provider: deposit.fiatAccount.provider,
                accountNumber: deposit.fiatAccount.accountNumber,
                accountName: deposit.fiatAccount.accountName,
              },

              // Confirmation details
              confirmedBy: staffId,
              confirmedAt: new Date().toISOString(),
              notes: data.notes,
            },
            status: 'POSTED',
            createdBy: staffId,
          },
        });

        // Update deposit transaction to COMPLETED
        const updatedDeposit = await tx.depositTransaction.update({
          where: { id: depositId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
            metadata: {
              ...((deposit.metadata as Record<string, unknown>) || {}),

              // Confirmation details
              confirmedBy: staffId,
              confirmedAt: new Date().toISOString(),

              // Bank references
              userBankReference: deposit.paymentReference,
              ourBankReference: data.bankReference,

              // Amounts
              requestedAmount,
              actualAmountReceived: amountToCredit,
              amountDifference: amountToCredit - requestedAmount,

              // Ledger
              ledgerEntryId: ledgerEntry.id,

              // Notes
              adminNotes: data.notes,
            },
          },
        });

        return {
          updatedDeposit,
          updatedBalance,
          ledgerEntry,
          availableBalanceBefore,
          availableBalanceAfter,
          pendingBalanceBefore,
          pendingBalanceAfter,
        };
      },
      {
        maxWait: 10000, // Wait up to 10s to get a transaction slot
        timeout: 15000, // Allow transaction to run for 15s
      },
    );

    // ==========================================
    // Step 3: Non-critical operations (outside transaction)
    // ==========================================

    // Create recent activity
    await this.prisma.recentActivity
      .create({
        data: {
          userId: deposit.userId,
          type: recentActions.FIAT_DEPOSIT_COMPLETED,
          description: `Deposit of GHS ${amountToCredit} confirmed and credited`,
          icon: 'CheckCircle',
        },
      })
      .catch((error) => {
        this.logger.error('Failed to create recent activity:', error);
      });

    // Create audit log
    await this.auditLogsService
      .createAuditLog({
        staffId,
        action: AuditAction.FIAT_DEPOSIT_COMPLETED,
        description: `Deposit confirmed: GHS ${amountToCredit} credited to ${deposit.user.email}`,
        resource: AuditResource.FIAT_DEPOSIT,
        resourceId: deposit.id,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        metadata: {
          targetUserId: deposit.userId,
          depositId: deposit.id,

          // Amounts
          requestedAmount,
          actualAmountReceived: amountToCredit,
          amountDifference: amountToCredit - requestedAmount,

          // References
          userReference: deposit.paymentReference,
          bankReference: data.bankReference,

          // Balances
          availableBalanceBefore: result.availableBalanceBefore,
          availableBalanceAfter: result.availableBalanceAfter,
          pendingBalanceBefore: result.pendingBalanceBefore,
          pendingBalanceAfter: result.pendingBalanceAfter,

          // Ledger
          ledgerEntryId: result.ledgerEntry.id,
        },
      })
      .catch((error) => {
        this.logger.error('Failed to create audit log:', error);
      });

    this.logger.log(
      `Deposit confirmed: ${depositId} | User: ${deposit.userId} | Amount: GHS ${amountToCredit} | Staff: ${staffId}`,
    );

    // Send notification (async, non-blocking)
    // void this.sendDepositConfirmationNotification(deposit.userId, {
    //   amount: amountToCredit,
    //   newBalance: result.availableBalanceAfter,
    //   reference: deposit.paymentReference,
    // });

    return {
      success: true,
      message: 'Deposit confirmed successfully',
      deposit: {
        id: result.updatedDeposit.id,
        status: result.updatedDeposit.status,
        requestedAmount,
        actualAmountReceived: amountToCredit,
        amountDifference: amountToCredit - requestedAmount,
        reference: deposit.paymentReference,
        completedAt: result.updatedDeposit.completedAt,
      },
      balance: {
        availableBefore: result.availableBalanceBefore,
        availableAfter: result.availableBalanceAfter,
        pendingBefore: result.pendingBalanceBefore,
        pendingAfter: result.pendingBalanceAfter,
      },
      ledgerEntryId: result.ledgerEntry.id,
      user: {
        id: deposit.user.id,
        email: deposit.user.email,
        name: `${deposit.user.firstName || ''} ${deposit.user.lastName || ''}`.trim(),
      },
    };
  }

  /**
   * [ADMIN] Reject manual deposit
   */
  async rejectManualDeposit(
    depositId: string,
    staffId: string,
    data: {
      reason: string;
      notes?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const deposit = await this.prisma.depositTransaction.findUnique({
      where: { id: depositId },
      include: { user: true },
    });

    if (!deposit) {
      throw new NotFoundException('Deposit not found');
    }

    if (deposit.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot reject deposit with status: ${deposit.status}`,
      );
    }

    const requestedAmount = deposit.fiatAmount.toNumber();

    // Execute transaction
    await this.prisma.$transaction(async (tx) => {
      // Remove from pending balance
      await tx.fiatBalance.update({
        where: { userId: deposit.userId },
        data: {
          pendingBalance: { decrement: requestedAmount },
          balanceVersion: { increment: 1 },
        },
      });

      // Update deposit to FAILED
      const updatedDeposit = await tx.depositTransaction.update({
        where: { id: depositId },
        data: {
          status: TransactionStatus.FAILED,
          metadata: {
            ...((deposit.metadata as Record<string, unknown>) || {}),
            rejectedBy: staffId,
            rejectedAt: new Date().toISOString(),
            rejectionReason: data.reason,
            rejectionNotes: data.notes,
          },
        },
      });

      return { updatedDeposit };
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.FIAT_DEPOSIT_REJECTED,
      description: `Deposit rejected: ${data.reason}`,
      resource: AuditResource.FIAT_DEPOSIT,
      resourceId: deposit.id,
      status: AuditStatus.SUCCESS,
      ipAddress,
      userAgent,
      metadata: {
        targetUserId: deposit.userId,
        amount: requestedAmount,
        reason: data.reason,
      },
    });

    this.logger.log(
      `Deposit rejected: ${depositId} | Reason: ${data.reason} | Staff: ${staffId}`,
    );

    return {
      success: true,
      message: 'Deposit rejected',
      depositId,
      reason: data.reason,
    };
  }

  // ==========================================
  // ADMIN: BALANCE RECONCILIATION
  // ==========================================

  /**
   * [ADMIN] Verify user balance integrity
   */
  async verifyUserBalance(userId: string) {
    const fiatBalance = await this.prisma.fiatBalance.findUnique({
      where: { userId },
    });

    if (!fiatBalance) {
      return {
        userId,
        isValid: true,
        cachedBalance: 0,
        computedBalance: 0,
        discrepancy: 0,
        message: 'No balance record found',
      };
    }

    // Compute balance from ledger entries
    const entries = await this.prisma.fiatLedgerEntry.findMany({
      where: {
        fiatBalanceId: fiatBalance.id,
        status: 'POSTED',
      },
    });

    let computedBalance = 0;
    for (const entry of entries) {
      if (entry.direction === 'CREDIT') {
        computedBalance += entry.amount.toNumber();
      } else {
        computedBalance -= entry.amount.toNumber();
      }
    }

    const cachedBalance = fiatBalance.availableBalance.toNumber();
    const discrepancy = cachedBalance - computedBalance;
    const isValid = Math.abs(discrepancy) < 0.01; // 1 pesewa tolerance

    // Update reconciliation status
    await this.prisma.fiatBalance.update({
      where: { id: fiatBalance.id },
      data: {
        lastReconciliation: new Date(),
        computedBalance,
        balanceDiscrepancy: discrepancy,
      },
    });

    if (!isValid) {
      this.logger.error(
        `Balance discrepancy detected! User: ${userId}, Cached: ${cachedBalance}, Computed: ${computedBalance}, Diff: ${discrepancy}`,
      );
    }

    return {
      userId,
      isValid,
      cachedBalance,
      computedBalance,
      discrepancy,
      message: isValid ? 'Balance is correct' : 'DISCREPANCY DETECTED!',
    };
  }

  /**
   * [ADMIN] Get ledger entries for a user
   */
  async getUserLedger(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const where: Prisma.FiatLedgerEntryWhereInput = { userId };

    if (options?.startDate || options?.endDate) {
      where.createdAt = {};
      if (options.startDate) {
        where.createdAt.gte = options.startDate;
      }
      if (options.endDate) {
        where.createdAt.lte = options.endDate;
      }
    }

    const [entries, total] = await Promise.all([
      this.prisma.fiatLedgerEntry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: options?.limit || 100,
        skip: options?.offset || 0,
      }),
      this.prisma.fiatLedgerEntry.count({ where }),
    ]);

    return {
      entries: entries.map((e) => ({
        id: e.id,
        type: e.type,
        amount: e.amount.toNumber(),
        direction: e.direction,
        balanceBefore: e.balanceBefore.toNumber(),
        balanceAfter: e.balanceAfter.toNumber(),
        description: e.description,
        status: e.status,
        referenceType: e.referenceType,
        referenceId: e.referenceId,
        createdAt: e.createdAt,
        createdBy: e.createdBy,
      })),
      pagination: {
        total,
        limit: options?.limit || 100,
        offset: options?.offset || 0,
        hasMore: (options?.offset || 0) + (options?.limit || 100) < total,
      },
    };
  }
}
