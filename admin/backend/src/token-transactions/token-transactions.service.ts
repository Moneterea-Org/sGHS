import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma, TransactionStatus, TransactionType } from '@prisma/client';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { LimitsService } from 'src/limits/limits.service';
import { tokenMintService } from 'src/blockchain-config/token-mint/token-mint.service';
import { AuditInfo, MintValidationResult } from '../../@types/mint';

/**
 * Constants for mint operations
 */
const MINT_CONSTANTS = {
  // Decimal places for GHS/sGHS (2 decimal places)
  DECIMAL_PLACES: 2,
  // Minimum amount that can be minted
  MIN_MINT_AMOUNT: 0.01,
  // Transaction timeout (10 seconds)
  TRANSACTION_TIMEOUT_MS: 10000,
  // Low minter allowance threshold (1000 sGHS)
  LOW_ALLOWANCE_THRESHOLD: 1000,
  // Warning minter allowance threshold (10,000 sGHS)
  WARNING_ALLOWANCE_THRESHOLD: 10000,
} as const;

/**
 * ==========================================
 * TOKEN TRANSACTION SERVICE
 * ==========================================
 *
 * This service handles the BUSINESS LOGIC for token minting:
 * - User validation
 * - Balance management
 * - Transaction limits
 * - Database operations
 * - Transaction orchestration
 *
 * Clear Separation of Concerns:
 * - TokenTransactionService = Business Logic Layer
 */
@Injectable()
export class TokenTransactionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly limitsService: LimitsService,
    private readonly tokenMintService: tokenMintService,
    private readonly auditLogsService: AuditLogsService,
    private readonly logger: Logger,
  ) {
    // Note: web3Provider is declared but not used - consider removing if not needed
  }

  async mintSGHS(
    staffId: string,
    mintId: string,
    auditInfo: AuditInfo & { notes?: string },
    idempotencyKey: string,
  ) {
    try {
      // Validate idempotency key is provided
      if (!idempotencyKey) {
        throw new BadRequestException(
          'Idempotency key is required to prevent duplicate mints',
        );
      }

      const validationResult = await this.validateMintRequest(mintId);

      // Generate transaction reference (use idempotency key)
      const reference = this.generateTransactionReference(idempotencyKey);

      // Check idempotency (must happen before reservation)
      // Reason: Prevents double spending if same request is retried
      const existingTransaction = await this.checkIdempotency(reference);
      if (existingTransaction) {
        return existingTransaction;
      }

      // Safety net: Check for recent pending mints with same parameters
      // This prevents double-clicks and race conditions
      await this.checkRecentPendingMints(
        validationResult.user.id,
        validationResult.amount,
        validationResult.chainConfig.chainId,
        validationResult.wallet.id,
      );

      let blockchainResult: {
        transactionHash: string;
        blockNumber: number;
        blockHash: string;
        gasUsed: bigint;
        gasPrice: bigint;
        gasFee: string;
      };

      try {
        blockchainResult = await this.tokenMintService.mintSGHS(
          validationResult.user.id,
          validationResult.wallet.address,
          Number(
            validationResult.amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES),
          ),
          validationResult.chainConfig.chainId,
        );
      } catch (blockchainError) {
        // Update transaction status to FAILED if blockchain mint fails (atomic update)
        await this.prisma.tokenTransaction.updateMany({
          where: { id: mintId, status: TransactionStatus.PENDING },
          data: { status: TransactionStatus.FAILED },
        });

        // Audit log for failure
        await this.logFailedMint(
          validationResult.user.id,
          validationResult.amount,
          mintId,
          validationResult.chainConfig.chainId,
          reference,
          blockchainError,
          auditInfo,
        );

        throw new BadRequestException(
          blockchainError instanceof Error
            ? blockchainError.message
            : 'Failed to mint sGHS. Your GHS balance has been restored.',
        );
      }

      let completedTransaction: Prisma.TokenTransactionGetPayload<{
        include: {
          wallet: true;
          user: {
            select: {
              id: true;
              email: true;
              firstName: true;
              lastName: true;
            };
          };
        };
      }>;
      try {
        completedTransaction = await this.confirmMintSuccess(
          mintId,
          blockchainResult,
          validationResult.amount,
          validationResult.user.id,
        );

        if (completedTransaction) {
          await this.logSuccessfulMint(
            validationResult.user.id,
            validationResult.amount,
            blockchainResult,
            mintId,
            auditInfo,
            validationResult,
            reference,
          );
        }

        return completedTransaction;
      } catch (dbError) {
        // Log this as a critical audit event
        try {
          await this.auditLogsService.createAuditLog({
            userId: validationResult.user.id,
            action: AuditAction.SGHS_MINTED,
            description: `CRITICAL: Blockchain mint succeeded but database confirmation failed. TxHash: ${blockchainResult.transactionHash}`,
            resource: AuditResource.TRANSACTION,
            resourceId: mintId,
            metadata: {
              amount: validationResult.amount,
              txHash: blockchainResult.transactionHash,
              blockNumber: blockchainResult.blockNumber,
              reference,
              error:
                dbError instanceof Error
                  ? dbError.message
                  : 'Unknown database error',
              critical: true,
            },
            ipAddress: auditInfo.ipAddress,
            userAgent: auditInfo.userAgent,
            status: AuditStatus.FAILED,
          });
        } catch (auditError) {
          this.logger.error('Failed to create critical audit log:', auditError);
        }

        // Throw a different error type to indicate this is a database error, not blockchain
        throw new InternalServerErrorException(
          `Blockchain mint succeeded (txHash: ${blockchainResult.transactionHash}), but failed to update database. ` +
            `This is a critical error. Your sGHS tokens were minted on-chain, but the transaction record may be incomplete. ` +
            `Please contact support with transaction hash: ${blockchainResult.transactionHash}`,
        );
      }
    } catch (error) {
      this.logger.error(`Error in mintSGHS:`, error);
      throw error;
    }
  }

  private async validateMintRequest(
    mintId: string,
  ): Promise<MintValidationResult> {
    const mintRequest = await this.prisma.tokenTransaction.findUnique({
      where: { id: mintId },
    });

    if (!mintRequest) {
      throw new NotFoundException('Mint request not found');
    }

    const { amount, userId, walletId, chainId } = mintRequest;

    if (!userId) {
      throw new BadRequestException('Mint request has no associated user');
    }

    if (!walletId) {
      throw new BadRequestException('Mint request has no associated wallet');
    }

    if (!chainId) {
      throw new BadRequestException('Mint request has no associated chain');
    }

    // Validate amount
    if (
      isNaN(Number(amount)) ||
      Number(amount) <= 0 ||
      Number(amount) < MINT_CONSTANTS.MIN_MINT_AMOUNT
    ) {
      throw new BadRequestException(
        `Invalid amount. Minimum: ${MINT_CONSTANTS.MIN_MINT_AMOUNT} GHS`,
      );
    }

    // Validate amount has correct decimal places
    const amountStr = amount.toString();
    const decimalParts = amountStr.split('.');
    if (
      decimalParts.length > 1 &&
      decimalParts[1].length > MINT_CONSTANTS.DECIMAL_PLACES
    ) {
      throw new BadRequestException(
        `Amount can have at most ${MINT_CONSTANTS.DECIMAL_PLACES} decimal places`,
      );
    }

    // Pre-fetch data for validation and response (read-only operations)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        kycStatus: true,
        status: true,
        blacklisted: true,
        kycTier: true,
        type: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userLimits = await this.limitsService.getUserLimits(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get and validate wallet
    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId: user.id,
        isActive: true,
        isVerified: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Verified wallet not found');
    }

    // Validate chain configuration
    const chainConfig = await this.chainConfigService.getChain(chainId);
    if (!chainConfig) {
      throw new BadRequestException(`Invalid chain: ${chainId}`);
    }

    // Check sGHS deployment on chain
    const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
    if (!sghsConfig.contractAddress) {
      throw new BadRequestException(
        `sGHS is not deployed on ${chainConfig.name}`,
      );
    }

    if (user.status !== 'ACTIVE') {
      throw new BadRequestException('User account is not active');
    }

    if (user.kycStatus !== 'VERIFIED') {
      throw new BadRequestException('User KYC is not verified');
    }

    if (user.blacklisted) {
      throw new BadRequestException('User account is blacklisted');
    }

    // Initialize or reset transaction limits
    await this.ensureTransactionLimitsInitialized(userId, user.type);

    // Validate single mint limit
    if (Number(amount) > userLimits.singleMintLimit) {
      throw new BadRequestException(
        `Amount exceeds single mint limit of GHS ${userLimits.singleMintLimit.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    // Validate daily mint limit
    if (Number(amount) > userLimits.dailyMintRemaining) {
      throw new BadRequestException(
        `Amount exceeds daily mint limit. Available: GHS ${userLimits.dailyMintRemaining.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    // Validate monthly mint limit
    if (Number(amount) > userLimits.monthlyMintRemaining) {
      throw new BadRequestException(
        `Amount exceeds monthly mint limit. Available: GHS ${userLimits.monthlyMintRemaining.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    return {
      amount: Number(amount),
      user: {
        id: user.id,
        email: user.email,
        status: user.status,
        kycStatus: user.kycStatus,
        kycTier: user.kycTier,
        blacklisted: user.blacklisted,
        type: user.type,
      },
      wallet: {
        id: wallet.id,
        address: wallet.address,
        preferredChainId: wallet.preferredChainId,
      },
      chainConfig: {
        chainId: chainConfig.chainId,
        name: chainConfig.name,
      },
      sghsConfig: {
        contractAddress: sghsConfig.contractAddress,
      },
      userLimits,
    };
  }

  /**
   * Ensure transaction limits are initialized and reset if needed
   */
  private async ensureTransactionLimitsInitialized(
    userId: string,
    userType: 'STANDARD' | 'BUSINESS',
  ): Promise<void> {
    let limitsTracking = await this.prisma.transactionLimits.findUnique({
      where: { userId },
    });

    // Create if doesn't exist
    if (!limitsTracking) {
      const defaultTier = userType === 'BUSINESS' ? 'TIER_2' : 'TIER_1';
      await this.limitsService.initializeLimits(userId, defaultTier);
      limitsTracking = await this.prisma.transactionLimits.findUnique({
        where: { userId },
      });
    }

    // Reset limits if needed (atomic operation)
    if (limitsTracking) {
      const now = new Date();
      const needsDailyReset =
        now.getTime() - limitsTracking.lastDailyReset.getTime() >
        24 * 60 * 60 * 1000;
      const needsMonthlyReset =
        now.getMonth() !== limitsTracking.lastMonthlyReset.getMonth() ||
        now.getFullYear() !== limitsTracking.lastMonthlyReset.getFullYear();

      if (needsDailyReset || needsMonthlyReset) {
        await this.prisma.transactionLimits.update({
          where: { userId },
          data: {
            ...(needsDailyReset && {
              dailyMinted: 0,
              dailyRedeemed: 0,
              dailyTransactionCount: 0,
              lastDailyReset: now,
            }),
            ...(needsMonthlyReset && {
              monthlyMinted: 0,
              monthlyRedeemed: 0,
              monthlyTransactionCount: 0,
              lastMonthlyReset: now,
            }),
          },
        });
      }
    }
  }

  /**
   * Generate transaction reference from idempotency key
   * Note: Idempotency key is now REQUIRED, no fallback generation
   */
  private generateTransactionReference(idempotencyKey: string): string {
    // Validate idempotency key format (alphanumeric, dashes, underscores, max 100 chars)
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(idempotencyKey)) {
      throw new BadRequestException(
        'Invalid idempotency key format. Must be alphanumeric with dashes/underscores, max 100 characters.',
      );
    }
    return idempotencyKey;
  }

  /**
   * Check idempotency - returns existing transaction if found
   */
  private async checkIdempotency(reference: string) {
    const existingTx = await this.prisma.tokenTransaction.findUnique({
      where: { reference },
      include: {
        wallet: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!existingTx) {
      return null;
    }

    // If already completed, return it (idempotent)
    if (existingTx.status === 'COMPLETED') {
      return existingTx;
    }

    // If pending, don't allow duplicate
    if (existingTx.status === 'PENDING') {
      throw new ConflictException(
        'Transaction is already being processed. Please wait.',
      );
    }

    // If failed, allow retry (log it)
    if (existingTx.status === 'FAILED') {
      return null; // Allow retry
    }

    return null;
  }

  /**
   * Check for recent pending mints with same parameters
   * This is a safety net to prevent double-clicks and race conditions
   * even if idempotency key somehow fails
   */
  private async checkRecentPendingMints(
    userId: string,
    amount: number,
    chainId: string,
    walletId: string,
  ): Promise<void> {
    const thirtySecondsAgo = new Date(Date.now() - 30000);

    const recentPendingMint = await this.prisma.tokenTransaction.findFirst({
      where: {
        userId,
        walletId,
        type: 'MINT',
        status: 'PENDING',
        amount: amount.toString(),
        chainId,
        initiatedAt: { gte: thirtySecondsAgo },
      },
      orderBy: { initiatedAt: 'desc' },
    });

    if (recentPendingMint) {
      throw new ConflictException(
        'A similar mint transaction is already being processed. Please wait 30 seconds before trying again.',
      );
    }
  }

  private async confirmMintSuccess(
    mintId: string,
    blockchainResult: {
      transactionHash: string;
      blockNumber: number;
      blockHash: string;
      gasUsed: bigint;
      gasPrice: bigint;
      gasFee: string;
    },
    amount: number,
    userId: string,
  ): Promise<
    Prisma.TokenTransactionGetPayload<{
      include: {
        wallet: true;
        user: {
          select: {
            id: true;
            email: true;
            firstName: true;
            lastName: true;
          };
        };
      };
    }>
  > {
    await this.prisma.$transaction(
      async (tx) => {
        // Update token transaction with blockchain details
        await tx.tokenTransaction.update({
          where: { id: mintId },
          data: {
            status: 'COMPLETED',
            txHash: blockchainResult.transactionHash, // Real txHash from blockchain
            blockNumber: blockchainResult.blockNumber,
            blockHash: blockchainResult.blockHash || null,
            gasUsed: blockchainResult.gasUsed?.toString(),
            gasPrice: blockchainResult.gasPrice?.toString(),
            gasFee: blockchainResult.gasFee,
            confirmedAt: new Date(),
          },
        });

        // Update transaction limits (atomic increment)
        await tx.transactionLimits.upsert({
          where: { userId },
          create: {
            userId,
            dailyMinted: amount,
            monthlyMinted: amount,
            dailyTransactionCount: 1,
            monthlyTransactionCount: 1,
            lastDailyReset: new Date(),
            lastMonthlyReset: new Date(),
            lastYearlyReset: new Date(),
          },
          update: {
            dailyMinted: { increment: amount },
            monthlyMinted: { increment: amount },
            dailyTransactionCount: { increment: 1 },
            monthlyTransactionCount: { increment: 1 },
          },
        });
      },
      {
        timeout: 30000, // 30 second timeout for the transaction
      },
    );

    // Get completed transaction with relations
    // Use a fresh query outside the transaction to ensure we get the latest state
    const completedTransaction = await this.prisma.tokenTransaction.findUnique({
      where: { id: mintId },
      include: {
        wallet: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!completedTransaction) {
      throw new Error(
        `Transaction ${mintId} not found after confirmation. ` +
          `This should not happen - transaction was created but not found after update.`,
      );
    }

    return completedTransaction;
  }

  /**
   * Log successful mint operation
   */
  private async logSuccessfulMint(
    userId: string,
    amount: number,
    blockchainResult: {
      transactionHash: string;
      blockNumber: number;
    },
    mintId: string,
    auditInfo: AuditInfo & { notes?: string },
    validationResult: MintValidationResult,
    reference: string,
  ): Promise<void> {
    try {
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.SGHS_MINTED,
        description: `Minted ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS on ${validationResult.chainConfig.name}`,
        resource: AuditResource.TRANSACTION,
        resourceId: mintId,
        metadata: {
          amount,
          walletAddress: validationResult.wallet.address,
          txHash: blockchainResult.transactionHash,
          chainId: validationResult.chainConfig.chainId,
          blockNumber: blockchainResult.blockNumber,
          reference,
          notes: auditInfo.notes,
        },
        ipAddress: auditInfo.ipAddress,
        userAgent: auditInfo.userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      this.logger.error(
        'Failed to create audit log for successful mint:',
        error,
      );
    }
  }

  /**
   * Log failed mint operation
   */
  private async logFailedMint(
    userId: string,
    amount: number,
    mintId: string,
    chainId: string,
    reference: string,
    error: unknown,
    auditInfo: AuditInfo & { notes?: string },
  ): Promise<void> {
    try {
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.SGHS_MINTED,
        description: `Failed to mint ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS - funds refunded`,
        resource: AuditResource.TRANSACTION,
        resourceId: mintId,
        metadata: {
          amount,
          chainId,
          reference,
          error: error instanceof Error ? error.message : 'Unknown error',
          notes: auditInfo.notes,
        },
        ipAddress: auditInfo.ipAddress,
        userAgent: auditInfo.userAgent,
        status: AuditStatus.FAILED,
      });
    } catch (error) {
      this.logger.error('Failed to create audit log for failed mint:', error);
    }
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================
  /**
   * Get transaction by ID
   */
  async getMintTransactionById(transactionId: string) {
    const transaction = await this.prisma.tokenTransaction.findFirst({
      where: {
        id: transactionId,
      },
      include: {
        wallet: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const chainConfig = await this.chainConfigService.getChain(
      transaction.chainId,
    );

    return {
      id: transaction.id,
      type: transaction.type,
      direction: transaction.direction,
      amount: transaction.amount.toString(),
      currency: transaction.currency,
      fromAddress: transaction.fromAddress,
      toAddress: transaction.toAddress,
      txHash: transaction.txHash,
      status: transaction.status,
      blockNumber: transaction.blockNumber,
      gasUsed: transaction.gasUsed,
      gasFee: transaction.gasFee?.toString(),
      description: transaction.description,
      createdAt: transaction.createdAt,
      confirmedAt: transaction.confirmedAt,
      explorerUrl: chainConfig
        ? `${chainConfig.blockExplorer}/tx/${transaction.txHash}`
        : null,
    };
  }

  /**
   * Get all transactions for user
   */
  async getAllMintTransactions(options?: {
    limit?: number;
    offset?: number;
    status?: TransactionStatus;
    type?: TransactionType;
  }) {
    const { limit = 20, offset = 0, status, type } = options || {};

    const where: Prisma.TokenTransactionWhereInput = {};
    if (status) where.status = status;
    if (type) where.type = type;

    const [transactions, total] = await Promise.all([
      this.prisma.tokenTransaction.findMany({
        where,
        include: {
          wallet: {
            select: { address: true },
          },
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          deposit: {
            select: {
              id: true,
              fiatAmount: true,
              fiatCurrency: true,
              paymentReference: true,
              paymentMethod: true,
              fiatAccount: {
                select: {
                  id: true,
                  accountName: true,
                  accountNumber: true,
                  provider: true,
                  type: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.tokenTransaction.count({ where }),
    ]);

    return {
      transactions,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }
}
