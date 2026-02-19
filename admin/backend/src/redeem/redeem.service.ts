import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class RedeemService {
  private readonly logger = new Logger(RedeemService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) {}

  /**
   * NOTE: Blockchain monitoring is handled by client's RedemptionSweeperService
   * Admin backend only handles approval, burn, and payout workflows
   * This method is kept for event-driven updates from the client backend
   */
  private async handleIncomingSGHS(event: {
    chainId: string;
    from: string;
    to: string;
    value: string;
    txHash: string;
    blockNumber: number;
  }) {
    try {
      const fromAddress = event.from.toLowerCase();
      const amount = parseFloat(ethers.formatUnits(event.value, 2));

      this.logger.log(
        `📥 Received ${amount} sGHS from ${fromAddress}. TxHash: ${event.txHash}`,
      );

      const existing = await this.prisma.redeemTransaction.findFirst({
        where: { userTxHash: event.txHash },
      });

      if (existing) {
        this.logger.log(`Already processed: ${event.txHash}`);
        return;
      }

      const userWallet = await this.prisma.wallet.findFirst({
        where: { address: fromAddress },
        include: {
          user: {
            include: {
              fiatAccounts: {
                where: { isActive: true },
              },
            },
          },
        },
      });

      if (!userWallet || !userWallet.user) {
        this.logger.warn(`Unknown sender: ${fromAddress}`);
        return;
      }

      const user = userWallet.user;
      const defaultFiatAccount = user.fiatAccounts[0];

      if (!defaultFiatAccount) {
        this.logger.error(`User ${user.id} has no default fiat account`);
        return;
      }

      const pendingRedemption = await this.prisma.redeemTransaction.findFirst({
        where: {
          userId: user.id,
          walletId: userWallet.id,
          chainId: event.chainId,
          status: 'AWAITING_SGHS',
        },
        orderBy: { createdAt: 'desc' },
      });

      if (pendingRedemption) {
        await this.updateRedemptionToPending(
          pendingRedemption.id,
          event.txHash,
          event.blockNumber,
        );

        this.logger.log(
          `Updated redemption ${pendingRedemption.id} to SGHS_RECEIVED for user ${user.id}`,
        );
        return;
      }

      const fees = await this.calculateFees(amount);

      await this.prisma.$transaction(async (tx) => {
        const redeem = await tx.redeemTransaction.create({
          data: {
            userId: user.id,
            walletId: userWallet.id,
            fiatAccountId: defaultFiatAccount.id,

            cryptoAmount: amount,
            fiatAmount: fees.fiatAmount,
            fiatCurrency: 'GHS',
            exchangeRate: 1,
            processingFee: fees.processingFee,
            totalFee: fees.processingFee,

            redeemMethod:
              defaultFiatAccount.type === 'BANK'
                ? 'BANK_TRANSFER'
                : 'MOBILE_MONEY',

            chainId: event.chainId,
            userTxHash: event.txHash,
            userTxBlockNumber: event.blockNumber,
            receivedAt: new Date(),

            status: 'SGHS_RECEIVED',

            description: `Direct redemption: ${amount} sGHS from ${user.email}`,

            metadata: {
              fromAddress,
              toAddress: event.to,
              userEmail: user.email,
              userName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
              fiatAccountDetails: {
                type: defaultFiatAccount.type,
                provider: defaultFiatAccount.provider,
                accountNumber: defaultFiatAccount.accountNumber,
                accountName: defaultFiatAccount.accountName,
              },
              receivedAt: new Date().toISOString(),
              directSend: true,
            },
          },
        });

        await tx.burnWallet.updateMany({
          where: { chainId: event.chainId },
          data: {
            totalReceived: { increment: amount },
            lastUsedAt: new Date(),
          },
        });

        this.logger.log(
          `Redemption created: ${redeem.id} | User: ${user.email} | Amount: ${amount} sGHS`,
        );
      });

      await this.auditLogsService.createAuditLog({
        userId: user.id,
        action: AuditAction.REDEEM_DETECTED,
        description: `Redemption detected: ${amount} sGHS received`,
        resource: 'REDEEM',
        resourceId: '',
        status: AuditStatus.SUCCESS,
        ipAddress: '',
        userAgent: '',
        metadata: {
          amount,
          userTxHash: event.txHash,
          userTxBlockNumber: event.blockNumber,
        },
      });
    } catch (error) {
      this.logger.error('Error handling incoming sGHS:', error);
    }
  }

  /**
   * Helper: Update redemption to SGHS_RECEIVED status
   * No balance changes - balances are computed from transactions
   */
  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.redeemTransaction.update({
        where: { id: redemptionId },
        data: {
          status: 'SGHS_RECEIVED',
          userTxHash: txHash,
          userTxBlockNumber: blockNumber,
          receivedAt: new Date(),
        },
      });

      const redemption = await tx.redeemTransaction.findUnique({
        where: { id: redemptionId },
      });

      const amount = redemption!.cryptoAmount.toNumber();

      await tx.burnWallet.updateMany({
        where: { chainId: redemption!.chainId },
        data: {
          totalReceived: { increment: amount },
          lastUsedAt: new Date(),
        },
      });
    });
  }

  /**
   * Create fee structure (Admin only)
   */
  async createFeeStructure(
    staffId: string,
    data: {
      processingFeeRate: number; // e.g., 0.01 for 1%
      minimumFee: number;
      maximumFee: number;
      notes?: string;
      effectiveFrom?: Date;
    },
  ) {
    // Deactivate current active structure
    await this.prisma.feeStructure.updateMany({
      where: { isActive: true },
      data: {
        isActive: false,
        effectiveUntil: new Date(),
      },
    });

    // Create new structure
    const structure = await this.prisma.feeStructure.create({
      data: {
        version: `v${Date.now()}`,
        processingFeeRate: data.processingFeeRate,
        minimumFee: data.minimumFee,
        maximumFee: data.maximumFee,
        isActive: true,
        effectiveFrom: data.effectiveFrom || new Date(),
        createdBy: staffId,
        notes: data.notes,
      },
    });

    this.logger.log(
      `New fee structure created: ${structure.version} by ${staffId}`,
    );

    return structure;
  }

  /**
   * Get all fee structures
   */
  async getAllFeeStructures() {
    return this.prisma.feeStructure.findMany({
      orderBy: { effectiveFrom: 'desc' },
    });
  }

  // Get fee structure by ID
  async getFeeStructureById(id: string) {
    return this.prisma.feeStructure.findUnique({
      where: { id },
    });
  }

  /**
   * Get active fee structure
   */
  async getActiveFeeStructure() {
    const structure = await this.prisma.feeStructure.findFirst({
      where: {
        isActive: true,
        effectiveFrom: { lte: new Date() },
        OR: [{ effectiveUntil: null }, { effectiveUntil: { gte: new Date() } }],
      },
      orderBy: { effectiveFrom: 'desc' },
    });

    if (!structure) {
      // Default structure
      return {
        processingFeeRate: new Decimal(0.01),
        minimumFee: new Decimal(1),
        maximumFee: new Decimal(100),
      };
    }

    return structure;
  }

  /**
   * Calculate fees using active structure
   */
  async calculateFees(cryptoAmount: number) {
    const structure = await this.getActiveFeeStructure();

    const feeRate = structure.processingFeeRate.toNumber();
    let processingFee = cryptoAmount * feeRate;

    // Apply min/max
    const min = structure.minimumFee.toNumber();
    const max = structure.maximumFee.toNumber();

    if (processingFee < min) processingFee = min;
    if (processingFee > max) processingFee = max;

    return {
      cryptoAmount,
      processingFee,
      fiatAmount: cryptoAmount - processingFee,
      feeRate: `${(feeRate * 100).toFixed(2)}%`,
    };
  }

  /**
   * ADMIN: Get all pending redemptions (SGHS_RECEIVED status only)
   */
  async getPendingRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'SGHS_RECEIVED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          receivedAt: 'asc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'SGHS_RECEIVED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,

        user: {
          id:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'id' in r.user
              ? (r.user as { id: string }).id
              : 'UNKNOWN',
          email:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'email' in r.user
              ? (r.user as { email: string }).email
              : 'Unknown',
          name:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'firstName' in r.user &&
            'lastName' in r.user
              ? `${(r.user as { firstName?: string; lastName?: string }).firstName || ''} ${(r.user as { firstName?: string; lastName?: string }).lastName || ''}`.trim()
              : 'Unknown User',
          kycStatus:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'kycStatus' in r.user
              ? (r.user as { kycStatus: string }).kycStatus
              : 'UNKNOWN',
        },

        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,

        fromWallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown', // type guard to ensure wallet is loaded
        },

        toAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'type' in r.fiatAccount
            ? {
                type: (r.fiatAccount as { type: string }).type,
                provider: (r.fiatAccount as { provider: string }).provider,
                accountNumber: (r.fiatAccount as { accountNumber: string })
                  .accountNumber,
                accountName: (r.fiatAccount as { accountName: string })
                  .accountName,
              }
            : null,

        chainId: r.chainId,
        userTxHash: typeof r.userTxHash === 'string' ? r.userTxHash : '',
        blockExplorer: this.getExplorerUrl(
          typeof r.userTxHash === 'string' ? r.userTxHash : '',
          r.chainId,
        ),

        receivedAt:
          r.receivedAt && typeof r.receivedAt !== 'object'
            ? r.receivedAt
            : null,
        createdAt: r.createdAt,
        status: r.status,

        metadata: r.metadata,
      })),

      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all failed redemptions (FAILED status)
   */
  async getFailedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'FAILED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          failedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'FAILED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'id' in r.user
              ? (r.user as { id: string }).id
              : 'UNKNOWN',
          email:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'email' in r.user
              ? (r.user as { email: string }).email
              : 'Unknown',
          name:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'firstName' in r.user &&
            'lastName' in r.user
              ? `${(r.user as { firstName?: string; lastName?: string }).firstName || ''} ${(r.user as { firstName?: string; lastName?: string }).lastName || ''}`.trim()
              : 'Unknown User',
          kycStatus:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'kycStatus' in r.user
              ? (r.user as { kycStatus: string }).kycStatus
              : 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        wallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown',
        },
        fromWallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown',
        },
        toAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'accountNumber' in r.fiatAccount &&
          'accountName' in r.fiatAccount &&
          'provider' in r.fiatAccount
            ? {
                type:
                  'type' in r.fiatAccount
                    ? (r.fiatAccount as { type: string }).type
                    : 'BANK',
                provider: (r.fiatAccount as { provider: string }).provider,
                accountNumber: (
                  r.fiatAccount as {
                    accountNumber: string;
                  }
                ).accountNumber,
                accountName: (r.fiatAccount as { accountName: string })
                  .accountName,
              }
            : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: typeof r.userTxHash === 'string' ? r.userTxHash : '',
        blockExplorer: this.getExplorerUrl(
          typeof r.userTxHash === 'string' ? r.userTxHash : '',
          r.chainId,
        ),
        failureReason: r.failureReason,
        failedAt: r.failedAt,
        receivedAt:
          r.receivedAt && typeof r.receivedAt !== 'object'
            ? r.receivedAt
            : null,
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all completed redemptions (COMPLETED status)
   */
  async getCompletedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'COMPLETED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          completedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'COMPLETED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'id' in r.user
              ? (r.user as { id: string }).id
              : 'UNKNOWN',
          email:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'email' in r.user
              ? (r.user as { email: string }).email
              : 'Unknown',
          name:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'firstName' in r.user &&
            'lastName' in r.user
              ? `${(r.user as { firstName?: string; lastName?: string }).firstName || ''} ${(r.user as { firstName?: string; lastName?: string }).lastName || ''}`.trim()
              : 'Unknown User',
          kycStatus:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'kycStatus' in r.user
              ? (r.user as { kycStatus: string }).kycStatus
              : 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown',
        },
        toAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'accountNumber' in r.fiatAccount &&
          'accountName' in r.fiatAccount &&
          'provider' in r.fiatAccount
            ? {
                type:
                  'type' in r.fiatAccount
                    ? (r.fiatAccount as { type: string }).type
                    : 'BANK',
                provider: (r.fiatAccount as { provider: string }).provider,
                accountNumber: (
                  r.fiatAccount as {
                    accountNumber: string;
                  }
                ).accountNumber,
                accountName: (r.fiatAccount as { accountName: string })
                  .accountName,
              }
            : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: typeof r.userTxHash === 'string' ? r.userTxHash : '',
        blockExplorer: this.getExplorerUrl(
          typeof r.userTxHash === 'string' ? r.userTxHash : '',
          r.chainId,
        ),
        receivedAt:
          r.receivedAt && typeof r.receivedAt !== 'object'
            ? r.receivedAt
            : null,
        completedAt: r.completedAt,
        payoutReference: r.payoutReference,
        payoutDate: r.payoutDate,
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all burned redemptions (BURNED status)
   */
  async getBurnedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'BURNED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          burnedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'BURNED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'id' in r.user
              ? (r.user as { id: string }).id
              : 'UNKNOWN',
          email:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'email' in r.user
              ? (r.user as { email: string }).email
              : 'Unknown',
          name:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'firstName' in r.user &&
            'lastName' in r.user
              ? `${(r.user as { firstName?: string; lastName?: string }).firstName || ''} ${(r.user as { firstName?: string; lastName?: string }).lastName || ''}`.trim()
              : 'Unknown User',
          kycStatus:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'kycStatus' in r.user
              ? (r.user as { kycStatus: string }).kycStatus
              : 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown',
        },
        toAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'accountNumber' in r.fiatAccount &&
          'accountName' in r.fiatAccount &&
          'provider' in r.fiatAccount
            ? {
                type:
                  'type' in r.fiatAccount
                    ? (r.fiatAccount as { type: string }).type
                    : 'BANK',
                provider: (r.fiatAccount as { provider: string }).provider,
                accountNumber: (
                  r.fiatAccount as {
                    accountNumber: string;
                  }
                ).accountNumber,
                accountName: (r.fiatAccount as { accountName: string })
                  .accountName,
              }
            : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: typeof r.userTxHash === 'string' ? r.userTxHash : '',
        blockExplorer: this.getExplorerUrl(
          typeof r.userTxHash === 'string' ? r.userTxHash : '',
          r.chainId,
        ),
        burnTxHash: typeof r.burnTxHash === 'string' ? r.burnTxHash : '',
        receivedAt:
          r.receivedAt && typeof r.receivedAt !== 'object'
            ? r.receivedAt
            : null,
        burnedAt: r.burnedAt,
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get redemptions with amount mismatches (SGHS_RECEIVED with requiresAdminReview)
   */
  async getAmountMismatchRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'SGHS_RECEIVED',
          metadata: {
            path: ['requiresAdminReview'],
            equals: true,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          receivedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: {
          status: 'SGHS_RECEIVED',
          metadata: {
            path: ['requiresAdminReview'],
            equals: true,
          },
        },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => {
        const metadata = r.metadata as Record<string, any> || {};
        return {
          id: r.id,
          user: {
            id: r.user?.id || 'UNKNOWN',
            email: r.user?.email || 'Unknown',
            name: `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Unknown User',
            kycStatus: r.user?.kycStatus || 'UNKNOWN',
          },
          cryptoAmount: r.cryptoAmount.toNumber(),
          fiatAmount: r.fiatAmount.toNumber(),
          processingFee: r.processingFee.toNumber(),
          currency: r.fiatCurrency,
          fromWallet: { address: r.wallet?.address || 'Unknown' },
          toAccount: r.fiatAccount ? {
            type: r.fiatAccount.type || 'BANK',
            provider: r.fiatAccount.provider,
            accountNumber: r.fiatAccount.accountNumber,
            accountName: r.fiatAccount.accountName,
          } : null,
          status: r.status,
          chainId: r.chainId,
          userTxHash: r.userTxHash || '',
          blockExplorer: this.getExplorerUrl(r.userTxHash || '', r.chainId),
          receivedAt: r.receivedAt,
          createdAt: r.createdAt,
          metadata: r.metadata,
          // Amount mismatch specific fields
          expectedAmount: parseFloat(metadata.expectedAmount || '0'),
          receivedAmount: parseFloat(metadata.actualAmount || '0'),
          difference: parseFloat(metadata.difference || '0'),
          differencePercentage: metadata.differencePercentage || '0%',
          amountMatch: metadata.amountMatch || 'UNKNOWN',
          requiresAdminReview: true,
        };
      }),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all approved redemptions (APPROVED status)
   */
  async getApprovedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'APPROVED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          approvedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'APPROVED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id: r.user?.id || 'UNKNOWN',
          email: r.user?.email || 'Unknown',
          name: `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Unknown User',
          kycStatus: r.user?.kycStatus || 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: { address: r.wallet?.address || 'Unknown' },
        toAccount: r.fiatAccount ? {
          type: r.fiatAccount.type || 'BANK',
          provider: r.fiatAccount.provider,
          accountNumber: r.fiatAccount.accountNumber,
          accountName: r.fiatAccount.accountName,
        } : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: r.userTxHash || '',
        blockExplorer: this.getExplorerUrl(r.userTxHash || '', r.chainId),
        receivedAt: r.receivedAt,
        approvedAt: r.approvedAt,
        approvedBy: r.approvedBy || 'Unknown',
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all burning redemptions (BURNING status)
   */
  async getBurningRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'BURNING',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          burnedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'BURNING' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id: r.user?.id || 'UNKNOWN',
          email: r.user?.email || 'Unknown',
          name: `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Unknown User',
          kycStatus: r.user?.kycStatus || 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: { address: r.wallet?.address || 'Unknown' },
        toAccount: r.fiatAccount ? {
          type: r.fiatAccount.type || 'BANK',
          provider: r.fiatAccount.provider,
          accountNumber: r.fiatAccount.accountNumber,
          accountName: r.fiatAccount.accountName,
        } : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: r.userTxHash || '',
        blockExplorer: this.getExplorerUrl(r.userTxHash || '', r.chainId),
        burnTxHash: r.burnTxHash || '',
        receivedAt: r.receivedAt,
        burnedAt: r.burnedAt,
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all payout initiated redemptions (PAYOUT_INITIATED status)
   */
  async getPayoutInitiatedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'PAYOUT_INITIATED',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'PAYOUT_INITIATED' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id: r.user?.id || 'UNKNOWN',
          email: r.user?.email || 'Unknown',
          name: `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Unknown User',
          kycStatus: r.user?.kycStatus || 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: { address: r.wallet?.address || 'Unknown' },
        toAccount: r.fiatAccount ? {
          type: r.fiatAccount.type || 'BANK',
          provider: r.fiatAccount.provider,
          accountNumber: r.fiatAccount.accountNumber,
          accountName: r.fiatAccount.accountName,
        } : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: r.userTxHash || '',
        blockExplorer: this.getExplorerUrl(r.userTxHash || '', r.chainId),
        burnTxHash: r.burnTxHash || '',
        payoutReference: r.payoutReference || '',
        payoutDate: r.payoutDate,
        receivedAt: r.receivedAt,
        burnedAt: r.burnedAt,
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all rejected redemptions (REJECTED or CANCELLED status)
   */
  async getRejectedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: {
            in: ['REJECTED', 'CANCELLED'],
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          rejectedAt: 'desc',
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: {
          status: {
            in: ['REJECTED', 'CANCELLED'],
          },
        },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        user: {
          id: r.user?.id || 'UNKNOWN',
          email: r.user?.email || 'Unknown',
          name: `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Unknown User',
          kycStatus: r.user?.kycStatus || 'UNKNOWN',
        },
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        fromWallet: { address: r.wallet?.address || 'Unknown' },
        toAccount: r.fiatAccount ? {
          type: r.fiatAccount.type || 'BANK',
          provider: r.fiatAccount.provider,
          accountNumber: r.fiatAccount.accountNumber,
          accountName: r.fiatAccount.accountName,
        } : null,
        status: r.status,
        chainId: r.chainId,
        userTxHash: r.userTxHash || '',
        blockExplorer: this.getExplorerUrl(r.userTxHash || '', r.chainId),
        receivedAt: r.receivedAt,
        rejectedAt: r.rejectedAt,
        rejectedBy: r.rejectedBy || 'Unknown',
        rejectionReason: (r.metadata as Record<string, any>)?.rejectionReason || '',
        createdAt: r.createdAt,
        metadata: r.metadata,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * ADMIN: Get all initiated redemptions (PENDING_APPROVAL status)
   */
  async getInitiatedRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycStatus: true,
            },
          },
          wallet: {
            select: {
              address: true,
            },
          },
          fiatAccount: {
            select: {
              type: true,
              provider: true,
              accountNumber: true,
              accountName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc', // Most recent first
        },
        take: limit,
        skip: offset,
      }),
      this.prisma.redeemTransaction.count({
        where: { status: 'AWAITING_SGHS' },
      }),
    ]);

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,

        user: {
          id:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'id' in r.user
              ? (r.user as { id: string }).id
              : 'UNKNOWN',
          email:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'email' in r.user
              ? (r.user as { email: string }).email
              : 'Unknown',
          name:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'firstName' in r.user &&
            'lastName' in r.user
              ? `${(r.user as { firstName?: string; lastName?: string }).firstName || ''} ${(r.user as { firstName?: string; lastName?: string }).lastName || ''}`.trim()
              : 'Unknown User',
          kycStatus:
            r.user &&
            typeof r.user === 'object' &&
            !(r.user instanceof Error) &&
            'kycStatus' in r.user
              ? (r.user as { kycStatus: string }).kycStatus
              : 'UNKNOWN',
        },

        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,

        fromWallet: {
          address:
            r.wallet &&
            typeof r.wallet === 'object' &&
            !(r.wallet instanceof Error) &&
            'address' in r.wallet
              ? (r.wallet as { address: string }).address
              : 'Unknown',
        },

        toAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'accountNumber' in r.fiatAccount &&
          'accountName' in r.fiatAccount &&
          'provider' in r.fiatAccount
            ? {
                type:
                  'type' in r.fiatAccount
                    ? (r.fiatAccount as { type: string }).type
                    : 'BANK',
                provider: (r.fiatAccount as { provider: string }).provider,
                accountNumber: (
                  r.fiatAccount as {
                    accountNumber: string;
                  }
                ).accountNumber,
                accountName: (r.fiatAccount as { accountName: string })
                  .accountName,
              }
            : null,

        status: r.status,
        redeemMethod: r.redeemMethod,
        chainId: r.chainId,
        userTxHash: typeof r.userTxHash === 'string' ? r.userTxHash : '',
        blockExplorer: this.getExplorerUrl(
          typeof r.userTxHash === 'string' ? r.userTxHash : '',
          r.chainId,
        ),

        receivedAt:
          r.receivedAt && typeof r.receivedAt !== 'object'
            ? r.receivedAt
            : null,
        createdAt: r.createdAt,

        metadata: r.metadata,
      })),

      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  /**
   * Step 2: Admin confirms and burns tokens
   */
  async confirmRedemption(
    redeemId: string,
    staffId: string,
    data: {
      confirmed: boolean;
      notes?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    let redeem = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: {
        user: true,
        wallet: true,
        fiatAccount: true,
      },
    });

    if (!redeem) {
      throw new NotFoundException('Redemption not found');
    }

    // Allow confirming SGHS_RECEIVED redemptions, or FAILED redemptions that can be retried
    if (redeem.status === 'FAILED') {
      // Check if this failed redemption can be retried
      // If burnTxHash exists, the burn actually succeeded and we shouldn't retry
      if (redeem.burnTxHash) {
        throw new BadRequestException(
          `Cannot retry failed redemption: burn transaction already exists (${redeem.burnTxHash}). This redemption was already burned.`,
        );
      }

      // Check if tokens were refunded (should be in metadata)
      const metadata = (redeem.metadata as Record<string, unknown>) || {};
      const previousFailureReason = redeem.failureReason;

      if (!metadata.tokensRefunded) {
        this.logger.warn(
          `Failed redemption ${redeemId} may not have been refunded. Proceeding with caution.`,
        );
      }

      // Reset status to SGHS_RECEIVED to allow retry
      await this.prisma.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'SGHS_RECEIVED',
          failureReason: null,
          failedAt: null,
          metadata: {
            ...metadata,
            retryAttempt: ((metadata.retryAttempt as number) || 0) + 1,
            previousFailureReason,
            retriedAt: new Date().toISOString(),
            retriedBy: staffId,
          },
        },
      });

      // Refetch redemption with updated status
      const updatedRedeem = await this.prisma.redeemTransaction.findUnique({
        where: { id: redeemId },
        include: {
          user: true,
          wallet: true,
          fiatAccount: true,
        },
      });

      if (!updatedRedeem) {
        throw new NotFoundException('Redemption not found after retry reset');
      }

      // Use updated redemption for rest of processing
      redeem = updatedRedeem;

      this.logger.log(
        `Retrying failed redemption ${redeemId}. Previous failure: ${previousFailureReason}`,
      );
    } else if (redeem.status !== 'SGHS_RECEIVED') {
      throw new BadRequestException(
        `Cannot confirm redemption with status: ${redeem.status}. Only SGHS_RECEIVED or FAILED (retry) redemptions can be confirmed.`,
      );
    }

    // ==========================================
    // REJECTION: Mark as rejected (tokens in burn wallet need manual handling)
    // ==========================================
    if (!data.confirmed) {
      await this.prisma.$transaction(async (tx) => {
        const amount = redeem.cryptoAmount.toNumber();

        await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'REJECTED',
            rejectedAt: new Date(),
            rejectedBy: staffId,
            metadata: {
              ...((redeem.metadata as object) || {}),
              rejectionReason: data.notes,
              rejectedBy: staffId,
              rejectedAt: new Date().toISOString(),
              tokensInBurnWallet: true,
              requiresTokenReturn: true,
            },
          },
        });

        await tx.transactionLimits.upsert({
          where: { userId: redeem.userId },
          create: {
            userId: redeem.userId,
            dailyRedeemed: 0,
            monthlyRedeemed: 0,
            dailyMinted: 0,
            monthlyMinted: 0,
            dailyTransactionCount: 0,
            monthlyTransactionCount: 0,
            lastDailyReset: new Date(),
            lastMonthlyReset: new Date(),
            lastYearlyReset: new Date(),
          },
          update: {
            dailyRedeemed: { decrement: amount },
            monthlyRedeemed: { decrement: amount },
          },
        });
      });

      return {
        success: true,
        message:
          'Redemption rejected. Tokens are in burn wallet and may need to be returned to user manually.',
        redeemId,
        note: 'Tokens received by burn wallet need manual handling',
      };
    }

    // ==========================================
    // APPROVAL: Burn tokens on-chain
    // ==========================================
    try {
      // Update to APPROVED then BURNING
      await this.prisma.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'APPROVED',
          approvedBy: staffId,
          approvedAt: new Date(),
        },
      });

      // Then update to BURNING
      await this.prisma.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'BURNING',
        },
      });

      // Burn tokens using token-burn service
      const burnResult = await this.tokenBurnService.burnTokens(
        redeem.chainId,
        redeem.cryptoAmount.toNumber(),
      );

      const gasFee = parseFloat(burnResult.gasFee);

      // ==========================================
      // Update redemption to BURNED
      // ==========================================
      await this.prisma.$transaction(async (tx) => {
        await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'BURNED',
            burnTxHash: burnResult.transactionHash,
            burnBlockNumber: burnResult.blockNumber,
            burnBlockHash: burnResult.blockHash,
            burnedAt: new Date(),
            gasFee,
            totalFee: redeem.processingFee.toNumber() + gasFee,
            metadata: {
              ...((redeem.metadata as object) || {}),
              burnTxHash: burnResult.transactionHash,
              burnBlockNumber: burnResult.blockNumber,
              gasFee,
              burnedBy: staffId,
              burnedAt: new Date().toISOString(),
            },
          },
        });

        await tx.transactionLimits.upsert({
          where: { userId: redeem.userId },
          create: {
            userId: redeem.userId,
            dailyRedeemed: 0,
            monthlyRedeemed: 0,
            dailyMinted: 0,
            monthlyMinted: 0,
            dailyTransactionCount: 0,
            monthlyTransactionCount: 0,
            lastDailyReset: new Date(),
            lastMonthlyReset: new Date(),
            lastYearlyReset: new Date(),
          },
          update: {
            dailyRedeemed: { increment: redeem.cryptoAmount.toNumber() },
            monthlyRedeemed: { increment: redeem.cryptoAmount.toNumber() },
          },
        });
      });

      // Audit log
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.SGHS_BURNED,
        description: `Burned ${redeem.cryptoAmount.toString()} sGHS for redemption ${redeemId}`,
        resource: 'REDEEM',
        resourceId: redeemId,
        status: AuditStatus.SUCCESS,
        ipAddress: ipAddress,
        userAgent: userAgent,
        metadata: {
          amount: redeem.cryptoAmount.toNumber(),
          burnTxHash: burnResult.transactionHash,
          blockNumber: burnResult.blockNumber,
          gasFee,
          targetUserId: redeem.userId,
        },
      });

      this.logger.log(
        `Redemption ${redeemId} burned successfully. Ready for payout.`,
      );

      return {
        success: true,
        message: 'sGHS burned successfully. Ready to send GHS to user.',
        redeemId,
        burnTxHash: burnResult.transactionHash,
        blockExplorer: this.getExplorerUrl(
          burnResult.transactionHash,
          redeem.chainId,
        ),
        nextStep: 'Send GHS to user bank account and mark as completed',
        payoutDetails: {
          amount: redeem.fiatAmount.toNumber(),
          currency: redeem.fiatCurrency,
          account:
            redeem.fiatAccount &&
            typeof redeem.fiatAccount === 'object' &&
            !(redeem.fiatAccount instanceof Error) &&
            'provider' in redeem.fiatAccount &&
            'accountNumber' in redeem.fiatAccount &&
            'accountName' in redeem.fiatAccount
              ? {
                  provider: (redeem.fiatAccount as { provider: string })
                    .provider,
                  accountNumber: (
                    redeem.fiatAccount as { accountNumber: string }
                  ).accountNumber,
                  accountName: (redeem.fiatAccount as { accountName: string })
                    .accountName,
                }
              : null,
        },
      };
    } catch (error) {
      this.logger.error(`Burn failed for ${redeemId}:`, error);

      // ==========================================
      // Mark as FAILED - tokens are in burn wallet
      // ==========================================
      try {
        await this.prisma.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'FAILED',
            failedAt: new Date(),
            failureReason:
              error instanceof Error ? error.message : 'Burn failed',
            metadata: {
              ...((redeem.metadata as object) || {}),
              burnError: error instanceof Error ? error.message : 'Unknown',
              tokensInBurnWallet: true,
              requiresTokenReturn: true,
              failedAt: new Date().toISOString(),
            },
          },
        });

        this.logger.warn(
          `Redemption ${redeemId} marked as FAILED. Tokens are in burn wallet.`,
        );
      } catch (updateError) {
        this.logger.error(
          `Critical: Failed to update redemption ${redeemId} status after burn failure:`,
          updateError,
        );
      }

      throw error;
    }
  }

  /**
   * Manually mark a failed redemption as refunded
   * In event-sourced system, tokens need to be returned via blockchain
   */
  async refundFailedRedemption(
    redeemId: string,
    staffId: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const redeem = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: {
        user: true,
        wallet: true,
        fiatAccount: true,
      },
    });

    if (!redeem) {
      throw new NotFoundException('Redemption not found');
    }

    if (redeem.status !== 'FAILED') {
      throw new BadRequestException(
        `Cannot refund redemption with status: ${redeem.status}. Only FAILED redemptions can be refunded.`,
      );
    }

    const metadata = (redeem.metadata as Record<string, unknown>) || {};
    if (metadata.tokensRefunded === true) {
      throw new BadRequestException(
        'Tokens have already been refunded for this redemption.',
      );
    }

    const amount = redeem.cryptoAmount.toNumber();

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.transactionLimits.upsert({
          where: { userId: redeem.userId },
          create: {
            userId: redeem.userId,
            dailyRedeemed: 0,
            monthlyRedeemed: 0,
            dailyMinted: 0,
            monthlyMinted: 0,
            dailyTransactionCount: 0,
            monthlyTransactionCount: 0,
            lastDailyReset: new Date(),
            lastMonthlyReset: new Date(),
            lastYearlyReset: new Date(),
          },
          update: {
            dailyRedeemed: { decrement: amount },
            monthlyRedeemed: { decrement: amount },
          },
        });

        await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            metadata: {
              ...metadata,
              tokensRefunded: true,
              refundedBy: staffId,
              refundedAt: new Date().toISOString(),
              refundType: 'manual',
            },
          },
        });
      });

      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.SGHS_MINTED,
        description: `Marked ${amount} sGHS as refunded for failed redemption ${redeemId}`,
        resource: 'REDEEM',
        resourceId: redeemId,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        metadata: {
          amount,
          chainId: redeem.chainId,
          targetUserId: redeem.userId,
          redemptionId: redeemId,
        },
      });

      this.logger.log(
        `Marked ${amount} sGHS as refunded for failed redemption ${redeemId}`,
      );

      return {
        success: true,
        message: `Marked as refunded. Ensure tokens are returned via blockchain if needed.`,
        redeemId,
        amount,
        chainId: redeem.chainId,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Failed to mark refund for redemption ${redeemId}:`,
        error,
      );
      throw new BadRequestException(
        `Failed to mark refund: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Step 3: Admin completes payout
   */
  async completeRedemption(
    redeemId: string,
    staffId: string,
    data: {
      payoutReference: string;
      payoutProvider?: string;
      payoutDate?: Date;
      notes?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const redeem = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: {
        user: true,
        fiatAccount: {
          select: {
            type: true,
            provider: true,
            accountNumber: true,
            accountName: true,
          },
        },
      },
    });

    if (!redeem) {
      throw new NotFoundException('Redemption not found');
    }

    if (redeem.status !== 'BURNED') {
      throw new BadRequestException(
        `Cannot complete redemption with status: ${redeem.status}. Must be BURNED first.`,
      );
    }

    if (data.payoutReference) {
      const existingWithReference =
        await this.prisma.redeemTransaction.findUnique({
          where: { payoutReference: data.payoutReference },
          select: { id: true },
        });

      if (existingWithReference && existingWithReference.id !== redeemId) {
        throw new BadRequestException(
          `Payout reference "${data.payoutReference}" is already used by another redemption.`,
        );
      }
    }

    const fiatAmount = redeem.fiatAmount.toNumber();
    const cryptoAmount = redeem.cryptoAmount.toNumber();
    const processingFee = redeem.processingFee.toNumber();

    const result = await this.prisma.$transaction(async (tx) => {
      const finalCompleted = await tx.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          metadata: {
            ...((redeem.metadata as object) || {}),
            payoutReference: data.payoutReference,
            payoutCompletedBy: staffId,
            payoutNotes: data.notes,
            completedAt: new Date().toISOString(),
          },
        },
      });

      return { completed: finalCompleted };
    });

    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.REDEEM_COMPLETED,
      description: `Redemption completed: ${fiatAmount.toFixed(2)} GHS sent to user`,
      resource: 'REDEEM',
      resourceId: redeemId,
      status: AuditStatus.SUCCESS,
      ipAddress: ipAddress,
      userAgent: userAgent,
      metadata: {
        targetUserId: redeem.userId,
        cryptoAmount,
        fiatAmount,
        processingFee,
        payoutReference: data.payoutReference,
        chainId: redeem.chainId,
        burnTxHash: redeem.burnTxHash,
      },
    });

    this.logger.log(
      `Redemption ${redeemId} completed. User received ${fiatAmount.toFixed(2)} GHS.`,
    );

    return {
      success: true,
      message: 'Redemption completed successfully',
      redeemId: result.completed.id,
      user: {
        email: redeem.user.email,
        name: `${redeem.user.firstName || ''} ${redeem.user.lastName || ''}`.trim(),
      },
      amount: fiatAmount,
      processingFee,
      payoutReference: data.payoutReference,
    };
  }

  /**
   * Cancel a redemption
   */
  async cancelRedemption(redeemId: string, staffId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: {
        user: true,
        redemptionAddress: true,
      },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    const cancellableStatuses = ['AWAITING_SGHS', 'SGHS_RECEIVED', 'APPROVED'];

    if (!cancellableStatuses.includes(redemption.status)) {
      throw new BadRequestException(
        `Cannot cancel redemption with status: ${redemption.status}. Only AWAITING_SGHS, SGHS_RECEIVED, or APPROVED redemptions can be cancelled.`,
      );
    }

    const amount = redemption.cryptoAmount.toNumber();

    await this.prisma.$transaction(async (tx) => {
      await tx.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          metadata: {
            ...((redemption.metadata as object) || {}),
            cancelledBy: staffId,
            cancelledAt: new Date().toISOString(),
          },
        },
      });

      if (redemption.redemptionAddress) {
        await tx.redemptionAddress.update({
          where: { id: redemption.redemptionAddress.id },
          data: {
            status: 'EXPIRED',
          },
        });
      }
    });

    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.REDEEM_CANCELLED,
      description: `Cancelled redemption ${redeemId} for ${amount} sGHS`,
      resource: 'REDEEM',
      resourceId: redeemId,
      status: AuditStatus.SUCCESS,
      ipAddress,
      userAgent,
      metadata: {
        amount,
        chainId: redemption.chainId,
        targetUserId: redemption.userId,
        previousStatus: redemption.status,
      },
    });

    this.logger.log(`Redemption ${redeemId} cancelled by staff ${staffId}`);

    return {
      success: true,
      message: 'Redemption cancelled successfully',
      redeemId,
      previousStatus: redemption.status,
    };
  }

  /**
   * Calculate processing time in a human-readable format
   */
  async getRedemptionByIdAdmin(redeemId: string) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            kycStatus: true,
            kycTier: true,
            status: true,
            blacklisted: true,
            createdAt: true,
          },
        },
        wallet: {
          select: {
            id: true,
            address: true,
            blockchain: true,
            isVerified: true,
            isDefault: true,
          },
        },
        fiatAccount: {
          select: {
            id: true,
            type: true,
            provider: true,
            accountNumber: true,
            accountName: true,
            isDefault: true,
            isVerified: true,
          },
        },
        redemptionAddress: true,
      },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    // Get chain info
    const chain = await this.chainConfigService.getChain(redemption.chainId);

    // Get approval/rejection staff details if applicable
    let approver: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
    } | null = null;
    let rejecter: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
    } | null = null;

    if (redemption.approvedBy) {
      approver = await this.prisma.staff.findUnique({
        where: { id: redemption.approvedBy },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      });
    }

    if (redemption.rejectedBy) {
      rejecter = await this.prisma.staff.findUnique({
        where: { id: redemption.rejectedBy },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      });
    }

    // Calculate processing time
    const processingTime = redemption.completedAt
      ? this.calculateProcessingTime(
          redemption.receivedAt,
          redemption.completedAt,
        )
      : null;

    // Build response
    return {
      id: redemption.id,
      status: redemption.status,

      // User information
      user: redemption.user
        ? {
            id: redemption.user.id,
            email: redemption.user.email,
            name: `${redemption.user.firstName || ''} ${redemption.user.lastName || ''}`.trim(),
            phone: redemption.user.phone,
            kycStatus: redemption.user.kycStatus,
            kycTier: redemption.user.kycTier,
            accountStatus: redemption.user.status,
            blacklisted: redemption.user.blacklisted,
            memberSince: redemption.user.createdAt,
          }
        : null,

      // Wallet information
      wallet: redemption.wallet
        ? {
            id: redemption.wallet.id,
            address: redemption.wallet.address,
            blockchain: redemption.wallet.blockchain,
            isVerified: redemption.wallet.isVerified,
            isDefault: redemption.wallet.isDefault,
          }
        : null,

      // Fiat account information
      fiatAccount: redemption.fiatAccount
        ? {
            id: redemption.fiatAccount.id,
            type: redemption.fiatAccount.type,
            provider: redemption.fiatAccount.provider,
            accountNumber: redemption.fiatAccount.accountNumber,
            accountName: redemption.fiatAccount.accountName,
            isDefault: redemption.fiatAccount.isDefault,
            isVerified: redemption.fiatAccount.isVerified,
          }
        : null,

      // Amount details
      amounts: {
        cryptoAmount: redemption.cryptoAmount.toNumber(),
        fiatAmount: redemption.fiatAmount.toNumber(),
        processingFee: redemption.processingFee.toNumber(),
        gasFee: redemption.gasFee ? redemption.gasFee.toNumber() : null,
        totalFee: redemption.totalFee.toNumber(),
        currency: redemption.fiatCurrency,
        exchangeRate: redemption.exchangeRate.toNumber(),
      },

      // Blockchain details
      blockchain: {
        chainId: redemption.chainId,
        chainName: chain?.name || 'Unknown',
        redeemMethod: redemption.redeemMethod,

        // Unique burn address for this redemption (HD Wallet)
        burnAddress: redemption.redemptionAddress
          ? {
              address: redemption.redemptionAddress.address,
              chainId: redemption.redemptionAddress.chainId,
              derivationPath: redemption.redemptionAddress.derivationPath,
              expectedAmount:
                redemption.redemptionAddress.expectedAmount.toNumber(),
              receivedAmount: redemption.redemptionAddress.receivedAmount
                ? redemption.redemptionAddress.receivedAmount.toNumber()
                : null,
              status: redemption.redemptionAddress.status,
            }
          : null,

        // User's send transaction
        userTransaction: {
          hash: redemption.userTxHash,
          blockNumber: redemption.userTxBlockNumber,
          confirmedAt: redemption.userTxConfirmedAt,
          explorerUrl: redemption.userTxHash
            ? this.getExplorerUrl(redemption.userTxHash, redemption.chainId)
            : null,
        },

        // Platform's burn transaction
        burnTransaction: {
          hash: redemption.burnTxHash,
          blockNumber: redemption.burnBlockNumber,
          blockHash: redemption.burnBlockHash,
          explorerUrl: redemption.burnTxHash
            ? this.getExplorerUrl(redemption.burnTxHash, redemption.chainId)
            : null,
        },
      },

      // Payout details
      payout: {
        reference: redemption.payoutReference,
        provider: redemption.payoutProvider,
        date: redemption.payoutDate,
        initiatedAt: redemption.payoutInitiatedAt,
      },

      // Compliance & approval
      compliance: {
        requiresApproval: redemption.requiresApproval,
        approvedBy: approver
          ? {
              id: approver.id,
              name: `${approver.firstName || ''} ${approver.lastName || ''}`.trim(),
              email: approver.email,
            }
          : null,
        approvedAt: redemption.approvedAt,
        rejectedBy: rejecter
          ? {
              id: rejecter.id,
              name: `${rejecter.firstName || ''} ${rejecter.lastName || ''}`.trim(),
              email: rejecter.email,
            }
          : null,
        rejectedAt: redemption.rejectedAt,
      },

      // Timestamps
      timeline: {
        initiated: redemption.initiatedAt,
        received: redemption.receivedAt,
        burned: redemption.burnedAt,
        payoutInitiated: redemption.payoutInitiatedAt,
        completed: redemption.completedAt,
        failed: redemption.failedAt,
        cancelled: redemption.cancelledAt,
        processingTime,
      },

      // Additional info
      description: redemption.description,
      failureReason: redemption.failureReason,
      metadata: redemption.metadata,

      // Audit timestamps
      createdAt: redemption.createdAt,
      updatedAt: redemption.updatedAt,
    };
  }

  /**
   * Calculate processing time in a human-readable format
   */
  private calculateProcessingTime(
    startDate: Date | null,
    endDate: Date | null,
  ): string | null {
    if (!startDate || !endDate) return null;

    const diffMs = endDate.getTime() - startDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffDays > 0) {
      const hours = Math.floor((diffMs % 86400000) / 3600000);
      return `${diffDays}d ${hours}h`;
    } else if (diffHours > 0) {
      const mins = Math.floor((diffMs % 3600000) / 60000);
      return `${diffHours}h ${mins}m`;
    } else if (diffMins > 0) {
      return `${diffMins}m`;
    } else {
      const secs = Math.floor(diffMs / 1000);
      return `${secs}s`;
    }
  }

  private getExplorerUrl(txHash: string, chainId: string): string {
    const explorers = {
      '1': 'https://etherscan.io',
      '42161': 'https://arbiscan.io',
      '137': 'https://polygonscan.com',
      '8453': 'https://basescan.org',
    };
    return `${explorers[chainId]}/tx/${txHash}`;
  }

  // ==========================================
  // RECONCILIATION: Fix historical data
  // ==========================================

  /**
   * Reconcile all user balances based on completed redemptions
   * This fixes historical data where TokenBalance.platformBurned wasn't updated
   * Run this ONCE after deploying the balance tracking fixes
   */
  async reconcileAllRedemptionBalances() {
    this.logger.log('Starting balance reconciliation for all users...');

    // Get all completed redemptions grouped by user
    const completedRedemptions = await this.prisma.redeemTransaction.findMany({
      where: {
        status: 'COMPLETED',
      },
      select: {
        id: true,
        userId: true,
        cryptoAmount: true,
        fiatAmount: true,
        processingFee: true,
        chainId: true,
        completedAt: true,
      },
      orderBy: { completedAt: 'asc' },
    });

    // Group by user
    const userRedemptions = new Map<
      string,
      {
        totalBurned: number;
        totalFiatReceived: number;
        totalFees: number;
        perChain: Map<string, number>;
        redemptionIds: string[];
      }
    >();

    for (const redemption of completedRedemptions) {
      const userId = redemption.userId;
      const cryptoAmount = redemption.cryptoAmount.toNumber();
      const fiatAmount = redemption.fiatAmount.toNumber();
      const processingFee = redemption.processingFee.toNumber();
      const chainId = redemption.chainId;

      if (!userRedemptions.has(userId)) {
        userRedemptions.set(userId, {
          totalBurned: 0,
          totalFiatReceived: 0,
          totalFees: 0,
          perChain: new Map(),
          redemptionIds: [],
        });
      }

      const userStats = userRedemptions.get(userId)!;
      userStats.totalBurned += cryptoAmount;
      userStats.totalFiatReceived += fiatAmount;
      userStats.totalFees += processingFee;
      userStats.redemptionIds.push(redemption.id);

      // Track per-chain burns
      const currentChainBurn = userStats.perChain.get(chainId) || 0;
      userStats.perChain.set(chainId, currentChainBurn + cryptoAmount);
    }

    const results: {
      userId: string;
      tokenBalanceFixed: boolean;
      fiatBalanceFixed: boolean;
      totalBurned: number;
      totalFiatReceived: number;
      error?: string;
    }[] = [];

    // Fix each user's balances
    for (const [userId, stats] of userRedemptions) {
      try {
        this.reconcileUserBalances(userId);
        results.push({
          userId,
          tokenBalanceFixed: true,
          fiatBalanceFixed: true,
          totalBurned: stats.totalBurned,
          totalFiatReceived: stats.totalFiatReceived,
        });
        this.logger.log(
          `Reconciled user ${userId}: burned=${stats.totalBurned}, fiatReceived=${stats.totalFiatReceived}`,
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        results.push({
          userId,
          tokenBalanceFixed: false,
          fiatBalanceFixed: false,
          totalBurned: stats.totalBurned,
          totalFiatReceived: stats.totalFiatReceived,
          error: errorMessage,
        });
        this.logger.error(
          `Failed to reconcile user ${userId}: ${errorMessage}`,
        );
      }
    }

    this.logger.log(
      `Reconciliation complete. Processed ${userRedemptions.size} users.`,
    );

    return {
      success: true,
      message: `Reconciled ${results.filter((r) => r.tokenBalanceFixed).length} of ${userRedemptions.size} users`,
      totalUsersProcessed: userRedemptions.size,
      totalRedemptionsProcessed: completedRedemptions.length,
      results,
    };
  }

  /**
   * Reconcile a single user's balances
   */
  private reconcileUserBalances(userId: string) {
    this.logger.log(
      `Balance reconciliation not needed for ${userId} - event-sourced system computes balances from transactions`,
    );
  }

  /**
   * Reconcile a single user's balances by userId
   * Note: In event-sourced system, balances are computed from transactions
   */
  reconcileSingleUserBalance(userId: string) {
    return {
      success: true,
      message: 'Event-sourced system - balances computed from transactions',
      userId,
    };
  }

  /**
   * Preview reconciliation without making changes
   * Note: In event-sourced system, this returns transaction summary
   */
  async previewReconciliation() {
    const completedRedemptions = await this.prisma.redeemTransaction.findMany({
      where: { status: 'COMPLETED' },
      select: {
        id: true,
        userId: true,
        cryptoAmount: true,
        fiatAmount: true,
      },
    });

    return {
      totalCompletedRedemptions: completedRedemptions.length,
      message: 'Event-sourced system - balances computed from transactions',
    };
  }

  /**
   * Admin review for amount mismatches (overpayment/underpayment)
   * Allows admin to decide how to handle redemptions where received amount differs from expected
   */
  async reviewAmountMismatch(
    redeemId: string,
    staffId: string,
    action: 'ACCEPT' | 'REJECT' | 'REFUND',
    notes?: string,
  ) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: { redemptionAddress: true, user: true },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    if (redemption.status !== 'SGHS_RECEIVED') {
      throw new BadRequestException(
        `Cannot review redemption with status: ${redemption.status}. Must be SGHS_RECEIVED.`,
      );
    }

    const metadata = (redemption.metadata as Record<string, any>) || {};
    
    if (!metadata.requiresAdminReview) {
      throw new BadRequestException(
        'This redemption does not have an amount mismatch requiring review',
      );
    }

    this.logger.log(
      `Admin ${staffId} reviewing amount mismatch for redemption ${redeemId}: ${action}`,
    );

    switch (action) {
      case 'ACCEPT':
        // Admin accepts the mismatched amount - tokens will be swept automatically
        await this.prisma.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            metadata: {
              ...metadata,
              adminReview: {
                approvedBy: staffId,
                approvedAt: new Date().toISOString(),
                action: 'ACCEPT',
                notes: notes || 'Admin accepted mismatched amount',
              },
              requiresAdminReview: false,
            },
          },
        });

        this.logger.log(
          `✅ Admin ${staffId} ACCEPTED amount mismatch for redemption ${redeemId}`,
        );

        return {
          success: true,
          action: 'ACCEPT',
          message: 'Amount accepted. Tokens will be swept to vault automatically.',
          redemption: {
            id: redemption.id,
            expectedAmount: metadata.expectedAmount,
            receivedAmount: metadata.actualAmount,
            difference: metadata.difference,
          },
        };

      case 'REJECT':
        // Admin rejects - redemption is cancelled
        // User's tokens remain in the unique address and can be refunded manually if needed
        await this.prisma.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'REJECTED',
            rejectedAt: new Date(),
            rejectedBy: staffId,
            metadata: {
              ...metadata,
              adminReview: {
                rejectedBy: staffId,
                rejectedAt: new Date().toISOString(),
                action: 'REJECT',
                notes: notes || 'Admin rejected due to amount mismatch',
              },
              requiresAdminReview: false,
            },
          },
        });

        if (redemption.redemptionAddress) {
          await this.prisma.redemptionAddress.update({
            where: { id: redemption.redemptionAddress.id },
            data: {
              status: 'EXPIRED',
            },
          });
        }

        this.logger.log(
          `❌ Admin ${staffId} REJECTED redemption ${redeemId} due to amount mismatch`,
        );

        return {
          success: true,
          action: 'REJECT',
          message: 'Redemption rejected. User can contact support for token recovery.',
          redemption: {
            id: redemption.id,
            expectedAmount: metadata.expectedAmount,
            receivedAmount: metadata.actualAmount,
            difference: metadata.difference,
          },
        };

      case 'REFUND':
        // For overpayments - admin accepts but marks for refund of difference
        // This requires manual intervention to return the excess tokens
        await this.prisma.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            metadata: {
              ...metadata,
              adminReview: {
                approvedBy: staffId,
                approvedAt: new Date().toISOString(),
                action: 'REFUND',
                notes: notes || 'Admin approved with refund of difference',
              },
              requiresAdminReview: false,
              refundRequired: true,
              refundAmount: metadata.difference,
            },
          },
        });

        this.logger.log(
          `💸 Admin ${staffId} APPROVED with REFUND for redemption ${redeemId}`,
        );

        return {
          success: true,
          action: 'REFUND',
          message: 'Approved with refund requirement. Manual refund of excess tokens required before proceeding.',
          redemption: {
            id: redemption.id,
            expectedAmount: metadata.expectedAmount,
            receivedAmount: metadata.actualAmount,
            difference: metadata.difference,
            refundAmount: metadata.difference,
          },
          note: 'The excess tokens must be manually returned to the user before burning. Tokens are currently held in the unique redemption address.',
        };

      default:
        throw new BadRequestException('Invalid action. Must be ACCEPT, REJECT, or REFUND');
    }
  }
}
