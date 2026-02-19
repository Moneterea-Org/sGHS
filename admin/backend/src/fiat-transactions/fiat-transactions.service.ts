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
    const result = await this.prisma.$transaction(async (tx) => {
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

            // Notes
            adminNotes: data.notes,
          },
        },
      });

      // Update the corresponding mint request to Pending (if exists)
      const updatedMintRequest = await tx.tokenTransaction.updateMany({
        where: {
          userId: deposit.userId,
          amount: requestedAmount,
          status: 'INITIATED',
          depositId: depositId,
        },
        data: {
          status: 'PENDING',
        },
      });

      return {
        updatedDeposit,
        updatedMintRequest,
      };
    });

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
        },
      })
      .catch((error) => {
        this.logger.error('Failed to create audit log:', error);
      });

    this.logger.log(
      `Deposit confirmed: ${depositId} | User: ${deposit.userId} | Amount: GHS ${amountToCredit} | Staff: ${staffId}`,
    );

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
      mintRequestUpdated: result.updatedMintRequest.count > 0,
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
    const result = await this.prisma.$transaction(async (tx) => {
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

      // Update corresponding mint request to FAILED (if exists)
      const updatedMintRequest = await tx.tokenTransaction.updateMany({
        where: {
          userId: deposit.userId,
          amount: requestedAmount,
          status: 'INITIATED',
          depositId: depositId,
        },
        data: {
          status: 'FAILED',
        },
      });

      return {
        updatedDeposit,
        updatedMintRequest,
      };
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
      mintRequestUpdated: result.updatedMintRequest.count > 0,
    };
  }
}
