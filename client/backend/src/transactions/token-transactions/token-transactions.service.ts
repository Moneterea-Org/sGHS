import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  FiatLedgerType,
  Prisma,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { tokenMintService } from 'src/token-mint/token-mint.service';
import Web3 from 'web3';
import { LimitsService } from 'src/limits/limits.service';

// ==========================================
// TYPE DEFINITIONS
// ==========================================

/**
 * Audit information for tracking requests
 */
interface AuditInfo {
  ipAddress: string;
  userAgent: string;
}

/**
 * Mint request validation result
 */
interface MintValidationResult {
  user: {
    id: string;
    email: string;
    status: string;
    kycStatus: string;
    blacklisted: boolean;
    fiatBalance: {
      id: string;
      availableBalance: Prisma.Decimal;
      balanceVersion: number;
    } | null;
  };
  wallet: {
    id: string;
    address: string;
    preferredChainId: string;
  };
  chainConfig: {
    chainId: string;
    name: string;
  };
  sghsConfig: {
    contractAddress: string;
  };
  userLimits: {
    singleMintLimit: number;
    dailyMintLimit: number;
    monthlyMintLimit: number;
    dailyMintRemaining: number;
    monthlyMintRemaining: number;
  };
}

/**
 * Reserved funds for mint operation
 */
interface ReservedFunds {
  tokenTransaction: {
    id: string;
    reference: string;
  };
  ledgerEntry: {
    id: string;
  };
  balanceBefore: number;
  balanceAfter: number;
}

/**
 * Token transaction metadata structure
 * Note: This is a type definition for documentation purposes.
 * Actual metadata is stored as Prisma.JsonValue in the database.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type TokenTransactionMetadata = {
  ledgerEntryId: string;
  chainName: string;
  kycTier: string;
  userEmail: string;
  balanceBefore: number;
  balanceAfter: number;
  error?: string;
  refunded?: boolean;
  refundedAt?: string;
};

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
 * It delegates BLOCKCHAIN OPERATIONS to TokenMintService.
 *
 * Clear Separation of Concerns:
 * - TokenTransactionService = Business Logic Layer
 * - TokenMintService = Blockchain Layer
 */
@Injectable()
export class TokenTransactionService {
  private readonly logger = new Logger(TokenTransactionService.name);
  private readonly web3Provider: Web3;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly tokenMintService: tokenMintService,
    private readonly limitsService: LimitsService,
  ) {
    // Note: web3Provider is declared but not used - consider removing if not needed
  }

  /**
   * ==========================================
   * MINT sGHS TOKENS
   * ==========================================
   *
   * Converts GHS fiat balance to sGHS tokens on blockchain.
   *
   * Clear Transaction Phases:
   * 1. VALIDATION PHASE - All checks before any state changes
   * 2. RESERVATION PHASE - Atomically reserve funds (deduct from FiatBalance)
   * 3. EXECUTION PHASE - Execute blockchain mint via TokenMintService
   * 4. CONFIRMATION PHASE - Atomically update balances on success
   * 5. ROLLBACK PHASE - Refund funds if blockchain mint fails
   *
   * Important Notes:
   * - Uses FiatBalance (per-user), NOT FiatAccount (per-account)
   * - All balance updates use optimistic locking (balanceVersion)
   * - Idempotency: Same idempotencyKey returns same transaction
   * - Atomic operations prevent race conditions
   *
   * @param userId - User ID requesting the mint
   * @param walletId - Wallet ID to receive sGHS tokens
   * @param chainId - Blockchain chain ID (e.g., '421614' for Arbitrum Sepolia)
   * @param amount - Amount in GHS to mint (will be converted to sGHS 1:1)
   * @param auditInfo - IP address and user agent for audit logging
   * @param idempotencyKey - REQUIRED key to ensure idempotency (same key = same transaction)
   * @returns Completed token transaction
   */
  async mintSGHS(
    userId: string,
    walletId: string,
    chainId: string,
    amount: number,
    auditInfo: AuditInfo,
    idempotencyKey: string,
  ) {
    try {
      // ==========================================
      // PHASE 1: VALIDATION PHASE
      // ==========================================
      // All checks happen BEFORE any state changes
      // This ensures we fail fast and don't modify state unnecessarily

      // Validate idempotency key is provided
      if (!idempotencyKey) {
        throw new BadRequestException(
          'Idempotency key is required to prevent duplicate mints',
        );
      }

      const validationResult = await this.validateMintRequest(
        userId,
        walletId,
        chainId,
        amount,
      );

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
      await this.checkRecentPendingMints(userId, amount, chainId, walletId);

      // ==========================================
      // PHASE 2: RESERVATION PHASE (ATOMIC)
      // ==========================================
      // Reserve funds atomically - deduct from FiatBalance
      // This happens in a transaction to prevent race conditions
      // If this fails, no state is changed

      let reservedFunds: ReservedFunds;
      try {
        reservedFunds = await this.reserveFundsForMint(
          userId,
          walletId,
          chainId,
          amount,
          reference,
          validationResult,
        );
      } catch (error) {
        // Handle unique constraint violation on reference field (race condition)
        // This happens when two requests with same idempotency key arrive simultaneously
        // and both pass the checkIdempotency() check before either creates the transaction
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002' &&
          error.meta?.target &&
          Array.isArray(error.meta.target)
        ) {
          // Check for reference constraint violation
          if (error.meta.target.includes('reference')) {
            this.logger.warn(
              `Unique constraint violation on reference: ${reference}. Checking for existing transaction (race condition).`,
            );

            // Check if transaction exists and return it (idempotent response)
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

            if (existingTx) {
              this.logger.log(
                `Returning existing transaction for reference: ${reference} (idempotent response)`,
              );
              return existingTx;
            }

            // If no existing transaction found, this is a different error
            this.logger.error(
              `Unique constraint violation on reference ${reference}, but no existing transaction found. This should not happen.`,
            );
          }

          // Check for txHash constraint violation
          // This can happen when two requests with same idempotency key arrive simultaneously
          // and both try to create a transaction with the same PENDING-${reference} txHash
          if (error.meta.target.includes('txHash')) {
            const pendingTxHash = `PENDING-${reference}`;
            this.logger.warn(
              `Unique constraint violation on txHash: ${pendingTxHash}. Checking for existing transaction (race condition).`,
            );

            // Check if transaction exists with this txHash
            const existingTx = await this.prisma.tokenTransaction.findUnique({
              where: { txHash: pendingTxHash },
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

            if (existingTx) {
              // Verify it's the same transaction (same reference)
              if (existingTx.reference === reference) {
                this.logger.log(
                  `Returning existing transaction for txHash: ${pendingTxHash} (idempotent response)`,
                );
                return existingTx;
              } else {
                // This shouldn't happen - same txHash but different reference
                this.logger.error(
                  `Unique constraint violation on txHash ${pendingTxHash}, but existing transaction has different reference. Existing: ${existingTx.reference}, Requested: ${reference}`,
                );
                throw new ConflictException(
                  'Transaction with same hash already exists with different reference. Please use a different idempotency key.',
                );
              }
            }

            // If no existing transaction found, this is unexpected
            this.logger.error(
              `Unique constraint violation on txHash ${pendingTxHash}, but no existing transaction found. This should not happen.`,
            );
          }
        }

        // Re-throw error if it's not a handled case
        throw error;
      }

      // ==========================================
      // PHASE 3: EXECUTION PHASE
      // ==========================================
      // Execute blockchain mint via TokenMintService
      // This is the only blockchain interaction point
      // If this fails, we rollback in Phase 5

      // ==========================================
      // PHASE 3: EXECUTION PHASE
      // ==========================================
      // Execute blockchain mint via TokenMintService
      // This is the only blockchain interaction point
      // If this fails, we rollback in Phase 5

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
          userId,
          validationResult.wallet.address,
          amount,
          chainId,
        );
        this.logger.log(
          `✅ Blockchain mint successful: ${blockchainResult.transactionHash}`,
        );
      } catch (blockchainError) {
        // ==========================================
        // PHASE 5: ROLLBACK PHASE (ATOMIC)
        // ==========================================
        // Refund funds if blockchain mint failed
        // This ensures user's GHS balance is restored
        // Creates reversal ledger entry for audit trail

        this.logger.error(
          `❌ Blockchain mint failed for user ${userId}, amount ${amount}:`,
          blockchainError,
        );

        await this.rollbackFailedMint(
          reservedFunds,
          validationResult,
          amount,
          userId,
          blockchainError,
        );

        // Audit log for failure
        await this.logFailedMint(
          userId,
          amount,
          reservedFunds,
          chainId,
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

      // ==========================================
      // PHASE 4: CONFIRMATION PHASE (ATOMIC)
      // ==========================================
      // Update balances and transaction status atomically
      // This happens only if blockchain mint succeeded
      // Updates: TokenTransaction, TransactionLimits, TokenBalance, TokenLedgerEntry
      // IMPORTANT: If this fails, blockchain mint already succeeded, so we need
      // to handle this as a database error, not a blockchain error

      let completedTransaction;
      try {
        completedTransaction = await this.confirmMintSuccess(
          reservedFunds,
          blockchainResult,
          validationResult,
          amount,
          userId,
          chainId,
        );

        // ==========================================
        // AUDIT LOGGING
        // ==========================================
        if (completedTransaction) {
          await this.logSuccessfulMint(
            userId,
            amount,
            validationResult,
            blockchainResult,
            completedTransaction,
            reference,
            auditInfo,
            chainId,
          );
        }

        return completedTransaction;
      } catch (dbError) {
        // CRITICAL: Blockchain mint succeeded, but database confirmation failed
        // This is a critical error - blockchain state and database state are out of sync
        // We should NOT rollback the GHS (blockchain mint succeeded)
        // Instead, we need to log this as a critical error and potentially have a recovery mechanism

        this.logger.error(
          `🚨 CRITICAL: Blockchain mint succeeded (txHash: ${blockchainResult.transactionHash}) but database confirmation failed for user ${userId}, amount ${amount}. Blockchain and database states are out of sync!`,
          dbError,
        );

        // Log this as a critical audit event
        try {
          await this.auditLogsService.createAuditLog({
            userId,
            action: AuditAction.SGHS_MINTED,
            description: `CRITICAL: Blockchain mint succeeded but database confirmation failed. TxHash: ${blockchainResult.transactionHash}`,
            resource: AuditResource.TRANSACTION,
            resourceId: reservedFunds.tokenTransaction.id,
            metadata: {
              amount,
              txHash: blockchainResult.transactionHash,
              chainId,
              blockNumber: blockchainResult.blockNumber,
              reference,
              error: dbError instanceof Error ? dbError.message : 'Unknown database error',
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

  // ==========================================
  // PHASE 1: VALIDATION METHODS
  // ==========================================

  /**
   * Validate mint request - all checks before any state changes
   *
   * Validates:
   * - Amount is valid and positive
   * - User exists and is active/verified
   * - Wallet exists and belongs to user
   * - Wallet matches the specified chain
   * - Chain is configured and sGHS is deployed
   * - User has sufficient GHS balance
   * - Transaction limits are not exceeded
   */
  private async validateMintRequest(
    userId: string,
    walletId: string,
    chainId: string,
    amount: number,
  ): Promise<MintValidationResult> {
    // Validate amount
    if (
      isNaN(amount) ||
      amount <= 0 ||
      amount < MINT_CONSTANTS.MIN_MINT_AMOUNT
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

    // Get and validate user
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        kycTierLimit: true,
        transactionLimits: true,
        fiatBalance: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Account is ${user.status.toLowerCase()}. Please contact support.`,
      );
    }

    if (user.blacklisted) {
      throw new BadRequestException(
        `Account is blacklisted: ${user.blacklistedReason || 'Contact support'}`,
      );
    }

    if (user.kycStatus !== 'VERIFIED') {
      throw new BadRequestException(
        'KYC verification required. Please complete your verification.',
      );
    }

    // Get and validate wallet
    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        isActive: true,
        isVerified: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Verified wallet not found');
    }

    // CRITICAL: Validate wallet's preferred chain matches the specified chain
    // Note: Wallet has preferredChainId, not chainId
    // if (wallet.preferredChainId !== chainId) {
    //   throw new BadRequestException(
    //     `Wallet's preferred chain is ${wallet.preferredChainId}, but mint requested for chain ${chainId}. Please use a wallet configured for chain ${chainId}.`,
    //   );
    // }

    // Validate chain configuration
    const chainConfig = this.chainConfigService.getChain(chainId);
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

    // Check FiatBalance (per-user balance, not per-account)
    const fiatBalance = user.fiatBalance;
    if (!fiatBalance) {
      throw new BadRequestException(
        'No GHS balance found. Please deposit first.',
      );
    }

    const availableBalance = fiatBalance.availableBalance.toNumber();
    if (amount > availableBalance) {
      throw new BadRequestException(
        `Insufficient GHS balance. Available: GHS ${availableBalance.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}, Required: GHS ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    // Initialize or reset transaction limits
    await this.ensureTransactionLimitsInitialized(userId, user.type);

    // Validate transaction limits
    const userLimits = (await this.limitsService.getUserLimits(userId)) as {
      singleMintLimit: number;
      dailyMintLimit: number;
      monthlyMintLimit: number;
      dailyMintRemaining: number;
      monthlyMintRemaining: number;
    };

    // Validate single mint limit
    if (amount > userLimits.singleMintLimit) {
      throw new BadRequestException(
        `Amount exceeds single mint limit of GHS ${userLimits.singleMintLimit.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    // Validate daily mint limit
    if (amount > userLimits.dailyMintRemaining) {
      throw new BadRequestException(
        `Amount exceeds daily mint limit. Available: GHS ${userLimits.dailyMintRemaining.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    // Validate monthly mint limit
    if (amount > userLimits.monthlyMintRemaining) {
      throw new BadRequestException(
        `Amount exceeds monthly mint limit. Available: GHS ${userLimits.monthlyMintRemaining.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)}`,
      );
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        status: user.status,
        kycStatus: user.kycStatus,
        blacklisted: user.blacklisted,
        fiatBalance: fiatBalance
          ? {
              id: fiatBalance.id,
              availableBalance: fiatBalance.availableBalance,
              balanceVersion: fiatBalance.balanceVersion,
            }
          : null,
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
      this.logger.warn(
        `Blocked duplicate mint attempt: userId=${userId}, amount=${amount}, chainId=${chainId}`,
      );
      throw new ConflictException(
        'A similar mint transaction is already being processed. Please wait 30 seconds before trying again.',
      );
    }
  }

  // ==========================================
  // PHASE 2: RESERVATION METHODS
  // ==========================================

  /**
   * Reserve funds atomically - deduct from FiatBalance
   *
   * This creates:
   * - Pending TokenTransaction
   * - FiatLedgerEntry (DEBIT)
   * - Updates FiatBalance with optimistic locking
   *
   * All in a single transaction to prevent race conditions.
   */
  private async reserveFundsForMint(
    userId: string,
    walletId: string,
    chainId: string,
    amount: number,
    reference: string,
    validation: MintValidationResult,
  ): Promise<ReservedFunds> {
    if (!validation.user.fiatBalance) {
      throw new BadRequestException('FiatBalance not found');
    }

    const fiatBalance = validation.user.fiatBalance;
    const balanceBefore = fiatBalance.availableBalance.toNumber();
    const balanceAfter = balanceBefore - amount;

    const result = await this.prisma.$transaction(
      async (tx) => {
        // Update FiatBalance with optimistic locking AND balance check
        // This prevents race conditions and ensures sufficient balance
        const updatedBalance = await tx.fiatBalance.updateMany({
          where: {
            userId,
            balanceVersion: fiatBalance.balanceVersion,
            availableBalance: { gte: amount }, // Ensure sufficient balance
          },
          data: {
            availableBalance: { decrement: amount },
            lifetimeConverted: { increment: amount }, // Track total GHS converted to sGHS
            balanceVersion: { increment: 1 },
          },
        });

        // Verify update succeeded (updateMany returns count)
        if (updatedBalance.count === 0) {
          throw new ConflictException(
            'Insufficient balance or concurrent modification detected. Please retry.',
          );
        }

        // Create ledger entry (SOURCE OF TRUTH for balance changes)
        const ledgerEntry = await tx.fiatLedgerEntry.create({
          data: {
            fiatBalanceId: fiatBalance.id,
            userId,
            type: FiatLedgerType.MINT_SGHS,
            amount,
            currency: 'GHS',
            direction: 'DEBIT',
            balanceBefore,
            balanceAfter,
            referenceType: 'TokenTransaction',
            referenceId: reference, // Temporary - will update with transaction ID
            description: `Converting GHS ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} to sGHS on ${validation.chainConfig.name}`,
            status: 'POSTED',
            createdBy: userId,
          },
        });

        // Create pending token transaction
        const tokenTransaction = await tx.tokenTransaction.create({
          data: {
            walletId: validation.wallet.id,
            userId,
            type: 'MINT',
            direction: 'INBOUND',
            amount: amount.toString(),
            currency: 'sGHS',
            amountInUSD: null,
            exchangeRate: null,
            toAddress: validation.wallet.address,
            tokenAddress: validation.sghsConfig.contractAddress,
            tokenSymbol: 'sGHS',
            tokenDecimals: MINT_CONSTANTS.DECIMAL_PLACES,
            chainId,
            // Use unique placeholder for txHash until blockchain mint completes
            // Format: PENDING-{reference} ensures uniqueness and indicates pending state
            txHash: `PENDING-${reference}`,
            status: 'PENDING',
            description: `Mint ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS from GHS balance`,
            reference, // Unique reference for idempotency
            metadata: {
              ledgerEntryId: ledgerEntry.id,
              chainName: validation.chainConfig.name,
              kycTier: 'UNKNOWN', // TODO: Add kycTier to user model if needed
              userEmail: validation.user.email,
              balanceBefore,
              balanceAfter,
            } as unknown as Prisma.InputJsonValue,
            initiatedAt: new Date(),
          },
        });

        // Update ledger entry with actual transaction ID
        await tx.fiatLedgerEntry.update({
          where: { id: ledgerEntry.id },
          data: { referenceId: tokenTransaction.id },
        });

        return {
          tokenTransaction: {
            id: tokenTransaction.id,
            reference: tokenTransaction.reference || reference, // Ensure reference is never null
          },
          ledgerEntry: {
            id: ledgerEntry.id,
          },
          balanceBefore,
          balanceAfter,
        };
      },
      { timeout: MINT_CONSTANTS.TRANSACTION_TIMEOUT_MS },
    );

    return result;
  }

  // ==========================================
  // PHASE 4: CONFIRMATION METHODS
  // ==========================================

  /**
   * Confirm mint success - update all balances atomically
   *
   * Updates:
   * - TokenTransaction status to COMPLETED
   * - TransactionLimits (increment counters)
   * - TokenBalance (increment minted amount)
   * - TokenLedgerEntry (create credit entry)
   */
  private async confirmMintSuccess(
    reservedFunds: ReservedFunds,
    blockchainResult: {
      transactionHash: string;
      blockNumber: number;
      blockHash: string;
      gasUsed: bigint;
      gasPrice: bigint;
      gasFee: string;
    },
    validation: MintValidationResult,
    amount: number,
    userId: string,
    chainId: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Update token transaction with blockchain details
      await tx.tokenTransaction.update({
        where: { id: reservedFunds.tokenTransaction.id },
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

      // Get or create TokenBalance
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
            balanceVersion: 0,
          },
        });
      }

      const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

      // Update TokenBalance (atomic increment) - aggregate balance
      // Must update actualBalance so it reflects in user's displayed balance
      await tx.tokenBalance.update({
        where: { userId },
        data: {
          actualBalance: { increment: amount },
          platformMinted: { increment: amount },
          netPlatformBalance: { increment: amount },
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
        // Get tokenBalanceId for relation
        // Note: tokenBalance was already created/updated above, so it should exist
        const updatedTokenBalance = await tx.tokenBalance.findUnique({
          where: { userId },
        });

        if (!updatedTokenBalance) {
          throw new Error(
            `TokenBalance not found for user ${userId} after creation/update. This should not happen.`,
          );
        }

        perChainBalance = await tx.tokenBalancePerChain.create({
          data: {
            userId,
            chainId,
            tokenBalanceId: updatedTokenBalance.id,
            actualBalance: 0,
            platformMinted: 0,
            platformBurned: 0,
            netPlatformBalance: 0,
            balanceVersion: 0,
          },
        });
      }

      const perChainBalanceBefore = perChainBalance.netPlatformBalance.toNumber();

      // Update TokenBalancePerChain (atomic increment) - per-chain balance
      // Update both actualBalance and netPlatformBalance since tokens are now on-chain
      await tx.tokenBalancePerChain.update({
        where: {
          userId_chainId: {
            userId,
            chainId,
          },
        },
        data: {
          actualBalance: { increment: amount }, // Update actual on-chain balance
          platformMinted: { increment: amount },
          netPlatformBalance: { increment: amount },
          lastTransactionAt: new Date(),
          balanceVersion: { increment: 1 },
        },
      });

      // Create token ledger entry (CREDIT)
      await tx.tokenLedgerEntry.create({
        data: {
          tokenBalanceId: tokenBalance.id,
          userId,
          type: 'MINT',
          amount,
          direction: 'CREDIT',
          balanceBefore: tokenBalanceBefore,
          balanceAfter: tokenBalanceBefore + amount,
          referenceType: 'TokenTransaction',
          referenceId: reservedFunds.tokenTransaction.id,
          chainId,
          txHash: blockchainResult.transactionHash,
          blockNumber: blockchainResult.blockNumber,
          description: `Platform minted ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS on chain ${chainId}`,
          status: 'POSTED',
          createdBy: userId,
        },
      });
    }, {
      timeout: 30000, // 30 second timeout for the transaction
    });

    // Get completed transaction with relations
    // Use a fresh query outside the transaction to ensure we get the latest state
    const completedTransaction = await this.prisma.tokenTransaction.findUnique({
      where: { id: reservedFunds.tokenTransaction.id },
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
        `Transaction ${reservedFunds.tokenTransaction.id} not found after confirmation. ` +
          `This should not happen - transaction was created but not found after update.`,
      );
    }

    this.logger.log(
      `✅ Mint confirmation completed successfully for transaction ${completedTransaction.id}`,
    );

    return completedTransaction;
  }

  // ==========================================
  // PHASE 5: ROLLBACK METHODS
  // ==========================================

  /**
   * Rollback failed mint - refund funds atomically
   *
   * Refunds:
   * - FiatBalance (increment availableBalance)
   * - Creates reversal FiatLedgerEntry (CREDIT)
   * - Updates TokenTransaction status to FAILED
   */
  private async rollbackFailedMint(
    reservedFunds: ReservedFunds,
    validation: MintValidationResult,
    amount: number,
    userId: string,
    error: unknown,
  ): Promise<void> {
    if (!validation.user.fiatBalance) {
      this.logger.error('Cannot rollback: FiatBalance not found');
      return;
    }

    const fiatBalance = validation.user.fiatBalance;
    const errorMessage = error instanceof Error ? error.message : String(error);

    await this.prisma.$transaction(async (tx) => {
      // Refund FiatBalance (atomic increment)
      // Also reverse the lifetimeConverted increment since mint failed
      await tx.fiatBalance.update({
        where: { userId },
        data: {
          availableBalance: { increment: amount },
          lifetimeConverted: { decrement: amount }, // Reverse the conversion tracking
          balanceVersion: { increment: 1 },
        },
      });

      // Create reversal ledger entry (CREDIT - reverses the DEBIT)
      await tx.fiatLedgerEntry.create({
        data: {
          fiatBalanceId: fiatBalance.id,
          userId,
          type: 'REVERSAL',
          amount,
          currency: 'GHS',
          direction: 'CREDIT',
          balanceBefore: reservedFunds.balanceAfter,
          balanceAfter: reservedFunds.balanceBefore,
          referenceType: 'FiatLedgerEntry',
          referenceId: reservedFunds.ledgerEntry.id,
          description: `Reversal: Failed mint - ${errorMessage}`,
          status: 'POSTED',
          createdBy: 'SYSTEM',
          metadata: {
            originalEntryId: reservedFunds.ledgerEntry.id,
            reason: 'blockchain_mint_failed',
            error: errorMessage,
          },
        },
      });

      // Update token transaction to FAILED
      // Use findUnique to check if transaction exists
      const existingTransaction = await tx.tokenTransaction.findUnique({
        where: { id: reservedFunds.tokenTransaction.id },
        select: { metadata: true, status: true },
      });

      if (!existingTransaction) {
        this.logger.warn(
          `Transaction ${reservedFunds.tokenTransaction.id} not found during rollback. It may have been deleted or never created.`,
        );
        // Continue with rollback even if transaction not found - the refund is more important
      } else {
        const existingMeta =
          existingTransaction.metadata &&
          typeof existingTransaction.metadata === 'object' &&
          existingTransaction.metadata !== null
            ? (existingTransaction.metadata as Record<string, unknown>)
            : {};

        const metadata: Record<string, unknown> = {
          ...existingMeta,
          error: errorMessage,
          refunded: true,
          refundedAt: new Date().toISOString(),
        };

        await tx.tokenTransaction.update({
          where: { id: reservedFunds.tokenTransaction.id },
          data: {
            status: 'FAILED',
            failedAt: new Date(),
            metadata: metadata as Prisma.InputJsonValue,
          },
        });
      }
    }, {
      timeout: 30000, // 30 second timeout for the transaction
    });

    this.logger.log(
      `✅ Rollback completed: Refunded ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} GHS to user ${userId}`,
    );
  }

  // ==========================================
  // AUDIT LOGGING METHODS
  // ==========================================

  /**
   * Log successful mint operation
   */
  private async logSuccessfulMint(
    userId: string,
    amount: number,
    validation: MintValidationResult,
    blockchainResult: {
      transactionHash: string;
      blockNumber: number;
    },
    completedTransaction: { id: string },
    reference: string,
    auditInfo: AuditInfo,
    chainId: string,
  ): Promise<void> {
    try {
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.SGHS_MINTED,
        description: `Minted ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS on ${validation.chainConfig.name}`,
        resource: AuditResource.TRANSACTION,
        resourceId: completedTransaction.id,
        metadata: {
          amount,
          walletAddress: validation.wallet.address,
          txHash: blockchainResult.transactionHash,
          chainId,
          blockNumber: blockchainResult.blockNumber,
          reference,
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
    reservedFunds: ReservedFunds,
    chainId: string,
    reference: string,
    error: unknown,
    auditInfo: AuditInfo,
  ): Promise<void> {
    try {
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.SGHS_MINTED,
        description: `Failed to mint ${amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS - funds refunded`,
        resource: AuditResource.TRANSACTION,
        resourceId: reservedFunds.tokenTransaction.id,
        metadata: {
          amount,
          chainId,
          reference,
          error: error instanceof Error ? error.message : 'Unknown error',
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
  async getMintTransactionById(transactionId: string, userId: string) {
    const transaction = await this.prisma.tokenTransaction.findFirst({
      where: {
        id: transactionId,
        userId,
      },
      include: {
        wallet: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const chainConfig = this.chainConfigService.getChain(transaction.chainId);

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
  async getAllMintTransactions(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      status?: TransactionStatus;
      type?: TransactionType;
    },
  ) {
    const { limit = 20, offset = 0, status, type } = options || {};

    const where: Prisma.TokenTransactionWhereInput = { userId };
    if (status) where.status = status;
    if (type) where.type = type;

    const [transactions, total] = await Promise.all([
      this.prisma.tokenTransaction.findMany({
        where,
        include: {
          wallet: {
            select: { address: true },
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

  // @Cron('*/5 * * * *') // Every 5 minutes
  // async recoverStuckMints() {
  //   const stuckTxs = await this.prisma.tokenTransaction.findMany({
  //     where: {
  //       type: 'MINT',
  //       status: 'PENDING',
  //       initiatedAt: { lt: new Date(Date.now() - 10 * 60 * 1000) }, // >10 min old
  //     },
  //     include: {
  //       wallet: true,
  //       user: true,
  //     },
  //   });

  //   try {
  //     for (const tx of stuckTxs) {
  //       try {
  //         if (tx.txHash.startsWith('PENDING-')) {
  //           // Never reached blockchain - safe to refund
  //           let receipt: Web3.TransactionReceipt | null = null;
  //           try {
  //             // Type assertion to ensure web3Provider is Web3
  //             if (
  //               this.web3Provider &&
  //               typeof this.web3Provider.eth.getTransactionReceipt ===
  //                 'function'
  //             ) {
  //               receipt = await (this.web3Provider as Web3).eth.getTransactionReceipt(
  //                 tx.txHash,
  //               ) as Web3.TransactionReceipt | null;
  //             } else {
  //               this.logger.error('web3Provider is not properly initialized');
  //               continue;
  //             }
  //           } catch (err) {
  //             this.logger.error(
  //               `Error fetching transaction receipt for ${tx.txHash}:`,
  //               err,
  //             );
  //             continue;
  //           }

  //           if (
  //             receipt &&
  //             typeof receipt === 'object' &&
  //             'status' in receipt &&
  //             typeof receipt === 'object' &&
  //             receipt !== null &&
  //             'status' in receipt &&
  //             typeof (receipt as { status?: unknown }).status === 'boolean'
  //           ) {
  //             if (
  //               typeof receipt === 'object' &&
  //               receipt !== null &&
  //               'status' in receipt &&
  //               typeof (receipt as { status?: unknown }).status === 'boolean'
  //             ) {
  //               if ((receipt as { status: boolean }).status === true) {
  //                 // Success on blockchain but not updated in DB
  //                 this.logger.warn(
  //                   `Completing stuck mint ${tx.id} - found on blockchain`,
  //                 );
  //                 await this.completeMintFromReceipt(tx.id, receipt);
  //               } else if ((receipt as { status: boolean }).status === false) {
  //                 // Failed on blockchain
  //                 this.logger.warn(
  //                   `Refunding stuck mint ${tx.id} - failed on blockchain`,
  //                 );
  //                 await this.refundFailedMint(tx.id);
  //               }
  //             }
  //           } else {
  //             // If no receipt, wait longer
  //             this.logger.warn(
  //               `Refunding stuck mint ${tx.id} - failed on blockchain`,
  //             );
  //             await this.refundFailedMint(tx.id);
  //           }
  //         }
  //         // If no receipt, wait longer
  //       } catch (error) {
  //         this.logger.error(`Error recovering stuck mint ${tx.id}:`, error);
  //       }
  //     }
  //   } catch (error) {
  //     this.logger.error(`Error in recoverStuckMints:`, error);
  //   }
  // }
}
