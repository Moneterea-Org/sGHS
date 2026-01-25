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
   * NOTE: Blockchain monitoring is now handled by RedemptionMonitorService
   * This method is kept for backward compatibility but should not be called directly
   * The cron-based monitoring service handles all AWAITING_SGHS redemptions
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

      // Check if already processed
      const existing = await this.prisma.redeemTransaction.findFirst({
        where: { userTxHash: event.txHash },
      });

      if (existing) {
        this.logger.log(`Already processed: ${event.txHash}`);
        return;
      }

      // Find user's wallet
      // Using findFirst since Prisma generated types may not recognize address as unique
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
        return; // Ignore unknown wallets
      }

      const user = userWallet.user;
      const defaultFiatAccount = user.fiatAccounts[0];

      if (!defaultFiatAccount) {
        this.logger.error(`User ${user.id} has no default fiat account`);
        return; // User must set fiat account first
      }

      // Check for pending AWAITING_SGHS redemption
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
        // UPDATE existing redemption
        await this.updateRedemptionToPending(
          pendingRedemption.id,
          event.txHash,
          event.blockNumber,
          user.id,
        );

        this.logger.log(
          `Updated redemption ${pendingRedemption.id} to PENDING for user ${user.id}`,
        );
        return;
      }

      // No matching redemption - create new one (direct send without using initialize flow)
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

            status: 'PENDING',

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

        // Deduct TokenBalance
        let tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId: user.id },
        });

        if (!tokenBalance) {
          tokenBalance = await tx.tokenBalance.create({
            data: {
              userId: user.id,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
            },
          });
        }

        const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();
        const chainId = event.chainId;

        // Update aggregate TokenBalance
        // Update both actualBalance and netPlatformBalance for proper tracking
        await tx.tokenBalance.update({
          where: { userId: user.id },
          data: {
            actualBalance: { decrement: amount },
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Get or create TokenBalancePerChain for this chain
        let perChainBalance = await tx.tokenBalancePerChain.findUnique({
          where: {
            userId_chainId: {
              userId: user.id,
              chainId,
            },
          },
        });

        if (!perChainBalance) {
          perChainBalance = await tx.tokenBalancePerChain.create({
            data: {
              userId: user.id,
              chainId,
              tokenBalanceId: tokenBalance.id,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
              balanceVersion: 0,
            },
          });
        }

        // Update per-chain TokenBalancePerChain
        // Update both actualBalance and netPlatformBalance for proper tracking
        await tx.tokenBalancePerChain.update({
          where: {
            userId_chainId: {
              userId: user.id,
              chainId,
            },
          },
          data: {
            actualBalance: { decrement: amount },
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // Create TokenLedgerEntry
        await tx.tokenLedgerEntry.create({
          data: {
            tokenBalanceId: tokenBalance.id,
            userId: user.id,
            type: 'BURN',
            amount,
            direction: 'DEBIT',
            balanceBefore: tokenBalanceBefore,
            balanceAfter: tokenBalanceBefore - amount,
            referenceType: 'RedeemTransaction',
            referenceId: redeem.id,
            chainId,
            txHash: event.txHash,
            blockNumber: event.blockNumber,
            description: `Redemption: ${amount} sGHS sent to burn wallet on chain ${chainId}`,
            status: 'PENDING',
            createdBy: user.id,
            metadata: {
              fromAddress,
              burnWalletAddress: event.to,
            },
          },
        });

        // Update platform wallet
        await tx.burnWallet.updateMany({
          where: { chainId: event.chainId },
          data: {
            totalReceived: { increment: amount },
            lastUsedAt: new Date(),
          },
        });

        // Update transaction limits (atomic increment) - increment redemption limits
        await tx.transactionLimits.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            dailyRedeemed: amount,
            monthlyRedeemed: amount,
            dailyMinted: 0,
            monthlyMinted: 0,
            dailyTransactionCount: 0,
            monthlyTransactionCount: 0,
            lastDailyReset: new Date(),
            lastMonthlyReset: new Date(),
            lastYearlyReset: new Date(),
          },
          update: {
            dailyRedeemed: { increment: amount },
            monthlyRedeemed: { increment: amount },
          },
        });

        this.logger.log(
          `Redemption created: ${redeem.id} | User: ${user.email} | Amount: ${amount} sGHS`,
        );
      });

      // Audit log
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
   * Helper: Update AWAITING_SGHS redemption to PENDING
   */
  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
    userId: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Update redemption status
      await tx.redeemTransaction.update({
        where: { id: redemptionId },
        data: {
          status: 'PENDING',
          userTxHash: txHash,
          userTxBlockNumber: blockNumber,
          receivedAt: new Date(),
        },
      });

      // Get TokenBalance
      let tokenBalance = await tx.tokenBalance.findUnique({
        where: { userId },
      });

      if (!tokenBalance) {
        tokenBalance = await tx.tokenBalance.create({
          data: {
            userId,
            platformMinted: 0,
            platformBurned: 0,
            netPlatformBalance: 0,
          },
        });
      }

      // Get redemption amount
      const redemption = await tx.redeemTransaction.findUnique({
        where: { id: redemptionId },
      });

      const amount = redemption!.cryptoAmount.toNumber();
      const chainId = redemption!.chainId;
      const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

      // Deduct TokenBalance (aggregate)
      // Update both actualBalance and netPlatformBalance for proper tracking
      await tx.tokenBalance.update({
        where: { userId },
        data: {
          actualBalance: { decrement: amount },
          platformBurned: { increment: amount },
          netPlatformBalance: { decrement: amount },
          lastTransactionAt: new Date(),
          balanceVersion: { increment: 1 },
        },
      });

      // Get or create TokenBalancePerChain for this chain
      let perChainBalance = await tx.tokenBalancePerChain.findUnique({
        where: {
          userId_chainId: {
            userId,
            chainId,
          },
        },
      });

      if (!perChainBalance) {
        perChainBalance = await tx.tokenBalancePerChain.create({
          data: {
            userId,
            chainId,
            tokenBalanceId: tokenBalance.id,
            platformMinted: 0,
            platformBurned: 0,
            netPlatformBalance: 0,
            balanceVersion: 0,
          },
        });
      }

      // Deduct TokenBalancePerChain (per-chain)
      // Update both actualBalance and netPlatformBalance for proper tracking
      await tx.tokenBalancePerChain.update({
        where: {
          userId_chainId: {
            userId,
            chainId,
          },
        },
        data: {
          actualBalance: { decrement: amount },
          platformBurned: { increment: amount },
          netPlatformBalance: { decrement: amount },
          lastTransactionAt: new Date(),
          balanceVersion: { increment: 1 },
        },
      });

      // Create TokenLedgerEntry
      await tx.tokenLedgerEntry.create({
        data: {
          tokenBalanceId: tokenBalance.id,
          userId,
          type: 'BURN',
          amount,
          direction: 'DEBIT',
          balanceBefore: tokenBalanceBefore,
          balanceAfter: tokenBalanceBefore - amount,
          referenceType: 'RedeemTransaction',
          referenceId: redemptionId,
          chainId,
          txHash,
          blockNumber,
          description: `Redemption confirmed: ${amount} sGHS sent to burn wallet on chain ${chainId}`,
          status: 'PENDING',
          createdBy: userId,
        },
      });

      // Update burn wallet stats
      await tx.burnWallet.updateMany({
        where: { chainId: redemption!.chainId },
        data: {
          totalReceived: { increment: amount },
          lastUsedAt: new Date(),
        },
      });

      // Update transaction limits (atomic increment) - increment redemption limits
      await tx.transactionLimits.upsert({
        where: { userId },
        create: {
          userId,
          dailyRedeemed: amount,
          monthlyRedeemed: amount,
          dailyMinted: 0,
          monthlyMinted: 0,
          dailyTransactionCount: 0,
          monthlyTransactionCount: 0,
          lastDailyReset: new Date(),
          lastMonthlyReset: new Date(),
          lastYearlyReset: new Date(),
        },
        update: {
          dailyRedeemed: { increment: amount },
          monthlyRedeemed: { increment: amount },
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
   * ADMIN: Get all pending redemptions (PENDING status only)
   */
  async getPendingRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'PENDING',
          // Explicitly exclude FAILED to prevent them from showing up
          NOT: { status: 'FAILED' },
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
        where: { status: 'PENDING' },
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
   * ADMIN: Get all initiated redemptions (AWAITING_SGHS status)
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

    // Allow confirming PENDING redemptions, or FAILED redemptions that can be retried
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

      // Reset status to PENDING to allow retry
      await this.prisma.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'PENDING',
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
    } else if (redeem.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot confirm redemption with status: ${redeem.status}. Only PENDING or FAILED (retry) redemptions can be confirmed.`,
      );
    }

    // ==========================================
    // REJECTION: Refund tokens to user
    // ==========================================
    if (!data.confirmed) {
      await this.prisma.$transaction(async (tx) => {
        const amount = redeem.cryptoAmount.toNumber();

        // Refund TokenBalance
        const tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId: redeem.userId },
        });

        if (tokenBalance) {
          const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();
          const chainId = redeem.chainId;

          // Reverse aggregate TokenBalance
          // Restore actualBalance and netPlatformBalance
          await tx.tokenBalance.update({
            where: { userId: redeem.userId },
            data: {
              actualBalance: { increment: amount }, // Restore actual balance
              platformBurned: { decrement: amount }, // Reverse burn
              netPlatformBalance: { increment: amount }, // Restore balance
              balanceVersion: { increment: 1 },
            },
          });

          // Reverse per-chain TokenBalancePerChain
          const perChainBalance = await tx.tokenBalancePerChain.findUnique({
            where: {
              userId_chainId: {
                userId: redeem.userId,
                chainId,
              },
            },
          });

          if (perChainBalance) {
            // Restore actualBalance and netPlatformBalance per-chain
            await tx.tokenBalancePerChain.update({
              where: {
                userId_chainId: {
                  userId: redeem.userId,
                  chainId,
                },
              },
              data: {
                actualBalance: { increment: amount }, // Restore actual balance
                platformBurned: { decrement: amount },
                netPlatformBalance: { increment: amount },
                balanceVersion: { increment: 1 },
              },
            });
          }

          // Create reversal token ledger entry
          await tx.tokenLedgerEntry.create({
            data: {
              tokenBalanceId: tokenBalance.id,
              userId: redeem.userId,
              type: 'MINT', // Reversal = mint back
              amount,
              direction: 'CREDIT',
              balanceBefore: tokenBalanceBefore,
              balanceAfter: tokenBalanceBefore + amount,
              referenceType: 'RedeemTransaction',
              referenceId: redeemId,
              chainId,
              description: `Redemption rejected - tokens restored on chain ${chainId}`,
              status: 'POSTED',
              createdBy: staffId,
              metadata: {
                rejectionReason: data.notes,
                originalRedeemId: redeemId,
              },
            },
          });

          // Update original pending entry to FAILED
          await tx.tokenLedgerEntry.updateMany({
            where: {
              referenceId: redeemId,
              status: 'PENDING',
            },
            data: {
              status: 'FAILED',
            },
          });

          // Reverse redemption limits (decrement since redemption is rejected)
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
        }

        // Update redemption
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
              tokensRefunded: true,
            },
          },
        });
      });

      return {
        success: true,
        message: 'Redemption rejected - tokens restored to user balance',
        redeemId,
      };
    }

    // ==========================================
    // APPROVAL: Burn tokens on-chain
    // ==========================================
    try {
      // Update to BURNING
      await this.prisma.redeemTransaction.update({
        where: { id: redeemId },
        data: {
          status: 'BURNING',
          approvedBy: staffId,
          approvedAt: new Date(),
        },
      });

      // Burn tokens using token-burn service
      const burnResult = await this.tokenBurnService.burnTokens(
        redeem.chainId,
        redeem.cryptoAmount.toNumber(),
      );

      const gasFee = parseFloat(burnResult.gasFee);

      // ==========================================
      // Update ledger entry to POSTED
      // ==========================================
      await this.prisma.$transaction(async (tx) => {
        // Update redemption to BURNED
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

        // Update TokenLedgerEntry to POSTED (burn confirmed)
        await tx.tokenLedgerEntry.updateMany({
          where: {
            referenceId: redeemId,
            type: 'BURN',
            status: 'PENDING',
          },
          data: {
            status: 'POSTED',
            txHash: burnResult.transactionHash,
            blockNumber: burnResult.blockNumber,
            metadata: {
              burnTxHash: burnResult.transactionHash,
              burnBlockNumber: burnResult.blockNumber,
              gasFee,
            },
          },
        });

        // Note: Redemption limits are already incremented when status changed to PENDING
        // No need to increment again here, just ensure they exist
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
            // Limits already incremented in updateRedemptionToPending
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
      // Mark as FAILED - NO automatic refund
      // Admins must manually refund if necessary via refundFailedRedemption endpoint
      // ==========================================
      try {
        // Mark original pending ledger entry as FAILED
        await this.prisma.tokenLedgerEntry.updateMany({
          where: {
            referenceId: redeemId,
            status: 'PENDING',
          },
          data: {
            status: 'FAILED',
          },
        });

        // Update redemption status to FAILED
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
              tokensRefunded: false, // No automatic refund - admin must refund manually
              requiresManualRefund: true,
              failedAt: new Date().toISOString(),
            },
          },
        });

        this.logger.warn(
          `Redemption ${redeemId} marked as FAILED. Admin must manually refund tokens if necessary via POST /api/staff/redemptions/${redeemId}/refund`,
        );
      } catch (updateError) {
        this.logger.error(
          `Critical: Failed to update redemption ${redeemId} status after burn failure:`,
          updateError,
        );
        // Don't throw - we've logged the error and the original error will be thrown
      }

      throw error;
    }
  }

  /**
   * Manually refund tokens for a failed redemption
   * This is used when the automatic refund transaction failed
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

    // Check if already refunded
    const metadata = (redeem.metadata as Record<string, unknown>) || {};
    if (metadata.tokensRefunded === true) {
      throw new BadRequestException(
        'Tokens have already been refunded for this redemption.',
      );
    }

    const amount = redeem.cryptoAmount.toNumber();
    const chainId = redeem.chainId;

    try {
      await this.prisma.$transaction(
        async (tx) => {
          // Refund TokenBalance
          const tokenBalance = await tx.tokenBalance.findUnique({
            where: { userId: redeem.userId },
          });

          if (!tokenBalance) {
            throw new NotFoundException('Token balance not found for user');
          }

          const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

          // Reverse aggregate TokenBalance
          // Restore actualBalance and netPlatformBalance
          await tx.tokenBalance.update({
            where: { userId: redeem.userId },
            data: {
              actualBalance: { increment: amount }, // Restore actual balance
              platformBurned: { decrement: amount },
              netPlatformBalance: { increment: amount },
              balanceVersion: { increment: 1 },
            },
          });

          // Reverse per-chain TokenBalancePerChain
          const perChainBalance = await tx.tokenBalancePerChain.findUnique({
            where: {
              userId_chainId: {
                userId: redeem.userId,
                chainId,
              },
            },
          });

          if (perChainBalance) {
            // Restore actualBalance and netPlatformBalance per-chain
            await tx.tokenBalancePerChain.update({
              where: {
                userId_chainId: {
                  userId: redeem.userId,
                  chainId,
                },
              },
              data: {
                actualBalance: { increment: amount }, // Restore actual balance
                platformBurned: { decrement: amount },
                netPlatformBalance: { increment: amount },
                balanceVersion: { increment: 1 },
              },
            });
          }

          // Create reversal entry
          const refundLedgerEntry = await tx.tokenLedgerEntry.create({
            data: {
              tokenBalanceId: tokenBalance.id,
              userId: redeem.userId,
              type: 'MINT',
              amount,
              direction: 'CREDIT',
              balanceBefore: tokenBalanceBefore,
              balanceAfter: tokenBalanceBefore + amount,
              referenceType: 'RedeemTransaction',
              referenceId: redeemId,
              chainId,
              description: `Manual refund for failed redemption on chain ${chainId}`,
              status: 'POSTED',
              createdBy: staffId,
              metadata: {
                refundType: 'manual',
                refundedBy: staffId,
                refundedAt: new Date().toISOString(),
                originalRedeemId: redeemId,
              },
            },
          });

          // Verify refund actually happened
          const refundLedgerEntryCreated = !!refundLedgerEntry;

          // Reverse redemption limits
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

          // Mark original entry as FAILED if it's still PENDING
          await tx.tokenLedgerEntry.updateMany({
            where: {
              referenceId: redeemId,
              status: 'PENDING',
            },
            data: {
              status: 'FAILED',
            },
          });

          // Only mark as refunded if we actually created a refund ledger entry
          // This ensures the refund actually happened, not just that the transaction succeeded
          const actuallyRefunded = refundLedgerEntryCreated;

          // Update redemption metadata to mark as refunded
          await tx.redeemTransaction.update({
            where: { id: redeemId },
            data: {
              metadata: {
                ...metadata,
                tokensRefunded: actuallyRefunded,
                refundedBy: staffId,
                refundedAt: new Date().toISOString(),
                refundType: 'manual',
                refundVerification: {
                  ledgerEntryCreated: actuallyRefunded,
                  verifiedAt: new Date().toISOString(),
                },
              },
            },
          });
        },
        {
          timeout: 30000,
          maxWait: 10000,
        },
      );

      // Audit log
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.SGHS_MINTED, // Using MINTED as refund action
        description: `Manually refunded ${amount} sGHS for failed redemption ${redeemId}`,
        resource: 'REDEEM',
        resourceId: redeemId,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        metadata: {
          amount,
          chainId,
          targetUserId: redeem.userId,
          redemptionId: redeemId,
        },
      });

      this.logger.log(
        `Successfully refunded ${amount} sGHS for failed redemption ${redeemId}`,
      );

      return {
        success: true,
        message: `Successfully refunded ${amount} sGHS to user`,
        redeemId,
        amount,
        chainId,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Failed to refund tokens for redemption ${redeemId}:`,
        error,
      );
      throw new BadRequestException(
        `Failed to refund tokens: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Step 3: Admin completes payout
   * Creates FiatLedgerEntry for audit trail and updates lifetime stats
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

    // Check if payoutReference already exists in another redemption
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

    // ==========================================
    // Execute all updates atomically
    // ==========================================
    const result = await this.prisma.$transaction(
      async (tx) => {
        // 1. Mark redemption as completed
        const completed = await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'COMPLETED',
            payoutReference: data.payoutReference,
            payoutDate: data.payoutDate || new Date(),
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

        // 2. Get or create FiatBalance for the user
        let fiatBalance = await tx.fiatBalance.findUnique({
          where: { userId: redeem.userId },
        });

        if (!fiatBalance) {
          // Create FiatBalance if it doesn't exist (edge case)
          fiatBalance = await tx.fiatBalance.create({
            data: {
              userId: redeem.userId,
              availableBalance: 0,
              pendingBalance: 0,
              reservedBalance: 0,
              currency: 'GHS',
              lifetimeDeposits: 0,
              lifetimeConverted: 0,
              lifetimeRedemptions: 0,
              lifetimeFees: 0,
              balanceVersion: 1,
            },
          });
        }

        // 3. Create FiatLedgerEntry for audit trail
        // Note: This is an EXTERNAL payout - money goes directly to user's bank/momo
        // The balanceBefore/After reflect that this doesn't change platform balance
        const ledgerEntry = await tx.fiatLedgerEntry.create({
          data: {
            fiatBalanceId: fiatBalance.id,
            userId: redeem.userId,
            type: 'REDEMPTION',
            amount: fiatAmount,
            currency: 'GHS',
            direction: 'CREDIT', // Money going TO user (payout)
            balanceBefore: fiatBalance.availableBalance.toNumber(),
            balanceAfter: fiatBalance.availableBalance.toNumber(), // No change to platform balance
            referenceType: 'RedeemTransaction',
            referenceId: redeemId,
            description: `Redemption payout: GHS ${fiatAmount.toFixed(2)} via ${redeem.redeemMethod}`,
            status: 'POSTED',
            createdBy: staffId,
            metadata: {
              // Redemption details
              cryptoAmount,
              processingFee,
              exchangeRate: redeem.exchangeRate.toNumber(),

              // Payout details
              payoutReference: data.payoutReference,
              payoutDate: (data.payoutDate || new Date()).toISOString(),
              payoutMethod: redeem.redeemMethod,

              // Destination account
              fiatAccount: redeem.fiatAccount
                ? {
                    type: redeem.fiatAccount.type,
                    provider: redeem.fiatAccount.provider,
                    accountNumber: redeem.fiatAccount.accountNumber,
                    accountName: redeem.fiatAccount.accountName,
                  }
                : null,

              // Blockchain details
              chainId: redeem.chainId,
              burnTxHash: redeem.burnTxHash,

              // Flag indicating this is an external payout (not affecting platform balance)
              externalPayout: true,

              // Admin notes
              adminNotes: data.notes,
            },
          },
        });

        // 4. Update FiatBalance lifetime stats
        await tx.fiatBalance.update({
          where: { userId: redeem.userId },
          data: {
            lifetimeRedemptions: { increment: fiatAmount },
            lifetimeFees: { increment: processingFee },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        // 5. Safety check: Ensure token balance was decremented
        // This handles cases where redemption was completed without going through normal flow
        // Check if there's a TokenLedgerEntry for this redemption
        const existingLedgerEntry = await tx.tokenLedgerEntry.findFirst({
          where: {
            referenceId: redeemId,
            referenceType: 'RedeemTransaction',
            type: 'BURN',
          },
        });

        // If no ledger entry exists, the balance wasn't decremented - fix it now
        if (!existingLedgerEntry) {
          this.logger.warn(
            `No TokenLedgerEntry found for redemption ${redeemId}. Balance may not have been decremented. Fixing now...`,
          );

          // Get or create TokenBalance
          let tokenBalance = await tx.tokenBalance.findUnique({
            where: { userId: redeem.userId },
          });

          if (!tokenBalance) {
            tokenBalance = await tx.tokenBalance.create({
              data: {
                userId: redeem.userId,
                platformMinted: 0,
                platformBurned: 0,
                netPlatformBalance: 0,
                actualBalance: 0,
                balanceVersion: 0,
              },
            });
          }

          const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

          // Decrement token balances
          await tx.tokenBalance.update({
            where: { userId: redeem.userId },
            data: {
              actualBalance: { decrement: cryptoAmount },
              platformBurned: { increment: cryptoAmount },
              netPlatformBalance: { decrement: cryptoAmount },
              lastTransactionAt: new Date(),
              balanceVersion: { increment: 1 },
            },
          });

          // Get or create per-chain balance
          let perChainBalance = await tx.tokenBalancePerChain.findUnique({
            where: {
              userId_chainId: {
                userId: redeem.userId,
                chainId: redeem.chainId,
              },
            },
          });

          if (!perChainBalance) {
            perChainBalance = await tx.tokenBalancePerChain.create({
              data: {
                userId: redeem.userId,
                chainId: redeem.chainId,
                tokenBalanceId: tokenBalance.id,
                platformMinted: 0,
                platformBurned: 0,
                netPlatformBalance: 0,
                actualBalance: 0,
                balanceVersion: 0,
              },
            });
          }

          // Update per-chain balance
          await tx.tokenBalancePerChain.update({
            where: {
              userId_chainId: {
                userId: redeem.userId,
                chainId: redeem.chainId,
              },
            },
            data: {
              actualBalance: { decrement: cryptoAmount },
              platformBurned: { increment: cryptoAmount },
              netPlatformBalance: { decrement: cryptoAmount },
              lastTransactionAt: new Date(),
              balanceVersion: { increment: 1 },
            },
          });

          // Create TokenLedgerEntry (backdated to redemption receivedAt if available)
          await tx.tokenLedgerEntry.create({
            data: {
              tokenBalanceId: tokenBalance.id,
              userId: redeem.userId,
              type: 'BURN',
              amount: cryptoAmount,
              direction: 'DEBIT',
              balanceBefore: tokenBalanceBefore,
              balanceAfter: tokenBalanceBefore - cryptoAmount,
              referenceType: 'RedeemTransaction',
              referenceId: redeemId,
              chainId: redeem.chainId,
              txHash: redeem.userTxHash || null,
              blockNumber: redeem.userTxBlockNumber || null,
              description: `Redemption completed: ${cryptoAmount} sGHS burned on chain ${redeem.chainId} (balance fixed during completion)`,
              status: 'POSTED',
              createdBy: staffId,
              metadata: {
                fixedDuringCompletion: true,
                fixedAt: new Date().toISOString(),
                fixedBy: staffId,
              },
            },
          });

          this.logger.log(
            `Fixed token balance for redemption ${redeemId}: Decremented ${cryptoAmount} sGHS`,
          );
        }

        return { completed, ledgerEntry };
      },
      {
        maxWait: 10000,
        timeout: 15000,
      },
    );

    // Audit log (outside transaction - non-critical)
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
        ledgerEntryId: result.ledgerEntry.id,
        chainId: redeem.chainId,
        burnTxHash: redeem.burnTxHash,
      },
    });

    this.logger.log(
      `Redemption ${redeemId} completed. User received ${fiatAmount.toFixed(2)} GHS. LedgerEntry: ${result.ledgerEntry.id}`,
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
      ledgerEntryId: result.ledgerEntry.id,
    };
  }

  /**
   * ADMIN: Get redemption details by ID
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
  async reconcileAllRedemptionBalances(staffId: string) {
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
        await this.reconcileUserBalances(userId, stats, staffId);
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
  private async reconcileUserBalances(
    userId: string,
    stats: {
      totalBurned: number;
      totalFiatReceived: number;
      totalFees: number;
      perChain: Map<string, number>;
      redemptionIds: string[];
    },
    staffId: string,
  ) {
    await this.prisma.$transaction(
      async (tx) => {
        // 1. Get current TokenBalance
        const tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId },
        });

        if (tokenBalance) {
          const currentBurned = tokenBalance.platformBurned.toNumber();
          const currentMinted = tokenBalance.platformMinted.toNumber();

          // Only update if there's a discrepancy
          if (currentBurned < stats.totalBurned) {
            const burnDifference = stats.totalBurned - currentBurned;

            // Update TokenBalance
            await tx.tokenBalance.update({
              where: { userId },
              data: {
                actualBalance: { decrement: burnDifference },
                platformBurned: stats.totalBurned, // Set to correct total
                netPlatformBalance: currentMinted - stats.totalBurned,
                balanceVersion: { increment: 1 },
                lastTransactionAt: new Date(),
              },
            });

            this.logger.log(
              `Updated TokenBalance for ${userId}: burned ${currentBurned} → ${stats.totalBurned}`,
            );
          }
        }

        // 2. Update per-chain balances
        for (const [chainId, chainBurned] of stats.perChain) {
          const perChainBalance = await tx.tokenBalancePerChain.findUnique({
            where: {
              userId_chainId: { userId, chainId },
            },
          });

          if (perChainBalance) {
            const currentChainBurned =
              perChainBalance.platformBurned.toNumber();
            const currentChainMinted =
              perChainBalance.platformMinted.toNumber();

            if (currentChainBurned < chainBurned) {
              const chainBurnDifference = chainBurned - currentChainBurned;

              await tx.tokenBalancePerChain.update({
                where: {
                  userId_chainId: { userId, chainId },
                },
                data: {
                  actualBalance: { decrement: chainBurnDifference },
                  platformBurned: chainBurned,
                  netPlatformBalance: currentChainMinted - chainBurned,
                  balanceVersion: { increment: 1 },
                  lastTransactionAt: new Date(),
                },
              });

              this.logger.log(
                `Updated TokenBalancePerChain for ${userId} on ${chainId}: burned ${currentChainBurned} → ${chainBurned}`,
              );
            }
          }
        }

        // 3. Update FiatBalance lifetime stats
        const fiatBalance = await tx.fiatBalance.findUnique({
          where: { userId },
        });

        if (fiatBalance) {
          const currentRedemptions = fiatBalance.lifetimeRedemptions.toNumber();
          const currentFees = fiatBalance.lifetimeFees.toNumber();

          // Only update if there's a discrepancy
          if (currentRedemptions < stats.totalFiatReceived) {
            await tx.fiatBalance.update({
              where: { userId },
              data: {
                lifetimeRedemptions: stats.totalFiatReceived,
                lifetimeFees: {
                  increment: stats.totalFees - (currentFees > 0 ? 0 : 0),
                },
                balanceVersion: { increment: 1 },
                lastTransactionAt: new Date(),
              },
            });

            this.logger.log(
              `Updated FiatBalance for ${userId}: lifetimeRedemptions ${currentRedemptions} → ${stats.totalFiatReceived}`,
            );
          }
        }

        // 4. Create reconciliation audit log entry
        await this.auditLogsService.createAuditLog({
          staffId,
          action: AuditAction.SYSTEM_MAINTENANCE,
          description: `Reconciled balances for user ${userId}: ${stats.totalBurned} sGHS burned, ${stats.totalFiatReceived} GHS received`,
          resource: 'USER_BALANCE',
          resourceId: userId,
          status: AuditStatus.SUCCESS,
          ipAddress: 'system',
          userAgent: 'reconciliation-script',
          metadata: {
            totalBurned: stats.totalBurned,
            totalFiatReceived: stats.totalFiatReceived,
            totalFees: stats.totalFees,
            redemptionCount: stats.redemptionIds.length,
            redemptionIds: stats.redemptionIds,
            reconciledAt: new Date().toISOString(),
          },
        });
      },
      {
        maxWait: 15000,
        timeout: 30000,
      },
    );
  }

  /**
   * Reconcile a single user's balances by userId
   * Useful for fixing individual users without running full reconciliation
   */
  async reconcileSingleUserBalance(userId: string, staffId: string) {
    this.logger.log(`Starting balance reconciliation for user ${userId}...`);

    // Get all completed redemptions for this user
    const completedRedemptions = await this.prisma.redeemTransaction.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      select: {
        id: true,
        cryptoAmount: true,
        fiatAmount: true,
        processingFee: true,
        chainId: true,
      },
    });

    if (completedRedemptions.length === 0) {
      return {
        success: true,
        message: 'No completed redemptions found for this user',
        userId,
        redemptionsFound: 0,
      };
    }

    // Calculate totals
    const stats = {
      totalBurned: 0,
      totalFiatReceived: 0,
      totalFees: 0,
      perChain: new Map<string, number>(),
      redemptionIds: [] as string[],
    };

    for (const redemption of completedRedemptions) {
      stats.totalBurned += redemption.cryptoAmount.toNumber();
      stats.totalFiatReceived += redemption.fiatAmount.toNumber();
      stats.totalFees += redemption.processingFee.toNumber();
      stats.redemptionIds.push(redemption.id);

      const chainId = redemption.chainId;
      const currentChainBurn = stats.perChain.get(chainId) || 0;
      stats.perChain.set(
        chainId,
        currentChainBurn + redemption.cryptoAmount.toNumber(),
      );
    }

    // Reconcile
    await this.reconcileUserBalances(userId, stats, staffId);

    return {
      success: true,
      message: `Reconciled balances for user ${userId}`,
      userId,
      redemptionsFound: completedRedemptions.length,
      totalBurned: stats.totalBurned,
      totalFiatReceived: stats.totalFiatReceived,
      totalFees: stats.totalFees,
    };
  }

  /**
   * Preview reconciliation without making changes
   * Shows what would be fixed
   */
  async previewReconciliation() {
    const completedRedemptions = await this.prisma.redeemTransaction.findMany({
      where: { status: 'COMPLETED' },
      select: {
        id: true,
        userId: true,
        cryptoAmount: true,
        fiatAmount: true,
        processingFee: true,
        chainId: true,
      },
    });

    // Group by user
    const userStats = new Map<
      string,
      {
        totalBurned: number;
        totalFiatReceived: number;
        redemptionCount: number;
      }
    >();

    for (const redemption of completedRedemptions) {
      const userId = redemption.userId;
      if (!userStats.has(userId)) {
        userStats.set(userId, {
          totalBurned: 0,
          totalFiatReceived: 0,
          redemptionCount: 0,
        });
      }
      const stats = userStats.get(userId)!;
      stats.totalBurned += redemption.cryptoAmount.toNumber();
      stats.totalFiatReceived += redemption.fiatAmount.toNumber();
      stats.redemptionCount++;
    }

    // Check current balances vs expected
    const discrepancies: {
      userId: string;
      currentBurned: number;
      expectedBurned: number;
      burnDifference: number;
      currentLifetimeRedemptions: number;
      expectedLifetimeRedemptions: number;
      fiatDifference: number;
    }[] = [];

    for (const [userId, stats] of userStats) {
      const [tokenBalance, fiatBalance] = await Promise.all([
        this.prisma.tokenBalance.findUnique({ where: { userId } }),
        this.prisma.fiatBalance.findUnique({ where: { userId } }),
      ]);

      const currentBurned = tokenBalance?.platformBurned.toNumber() || 0;
      const currentLifetimeRedemptions =
        fiatBalance?.lifetimeRedemptions.toNumber() || 0;

      if (
        currentBurned !== stats.totalBurned ||
        currentLifetimeRedemptions !== stats.totalFiatReceived
      ) {
        discrepancies.push({
          userId,
          currentBurned,
          expectedBurned: stats.totalBurned,
          burnDifference: stats.totalBurned - currentBurned,
          currentLifetimeRedemptions,
          expectedLifetimeRedemptions: stats.totalFiatReceived,
          fiatDifference: stats.totalFiatReceived - currentLifetimeRedemptions,
        });
      }
    }

    return {
      totalUsersWithRedemptions: userStats.size,
      totalCompletedRedemptions: completedRedemptions.length,
      usersNeedingReconciliation: discrepancies.length,
      discrepancies,
    };
  }
}
