import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  PaymentMethod,
  Prisma,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import Web3 from 'web3';
import { LimitsService } from 'src/limits/limits.service';
import {
  AuditInfo,
  MintValidationResult,
  ReservedFunds,
} from 'src/@types/mint';
import { FiatTransactionService } from '../fiat-transactions/fiat-transactions.service';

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
 * It delegates BLOCKCHAIN OPERATIONS to TokenMintService. // TO BE REMOVED
 *
 * Clear Separation of Concerns:
 * - TokenTransactionService = Business Logic Layer
 * - TokenMintService = Blockchain Layer // TO BE REMOVED (blockchain logic will be integrated here in the future)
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
    private readonly fiatTransactionService: FiatTransactionService,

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
   * 2. RESERVATION PHASE - Create deposit transaction for tracking
   * 4. CONFIRMATION PHASE - Update transaction status on success
   * 5. ROLLBACK PHASE - Mark as failed if blockchain mint fails
   *
   * Important Notes:
   * - Balances are computed from transactions (event-sourced)
   * - All updates use database transactions for atomicity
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
  async initiateMintSGHS(
    userId: string,
    walletId: string,
    chainId: string,
    amount: number,
    fiatAccountId: string,
    paymentMethod: PaymentMethod,
    paymentAccountId: string,
    depositReference: string,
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
        fiatAccountId,
        paymentMethod,
        paymentAccountId,
        depositReference,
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
          reference,
          validationResult,
        );
        return reservedFunds;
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
        }

        // Re-throw error if it's not a handled case
        throw error;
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
    fiatAccountId: string,
    paymentMethod: PaymentMethod,
    paymentAccountId: string,
    referenceNumber: string,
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

    // Validate reference number is provided
    if (!referenceNumber || referenceNumber.trim().length === 0) {
      throw new BadRequestException(
        'Payment reference number is required. Please provide the transaction reference from your bank/mobile money.',
      );
    }

    // Pre-fetch data for validation and response (read-only operations)
    const [user, userLimits, fiatAccount, paymentAccount] = await Promise.all([
      this.prisma.user.findUnique({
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
      }),
      this.limitsService.getUserLimits(userId),
      this.prisma.fiatAccount.findFirst({
        where: {
          id: fiatAccountId,
          userId,
          isActive: true,
        },
        select: {
          id: true,
          accountNumber: true,
          accountName: true,
          provider: true,
        },
      }),
      this.prisma.paymentAccount.findUnique({
        where: { id: paymentAccountId },
        select: {
          id: true,
          type: true,
          provider: true,
        },
      }),
    ]);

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

    if (!user) {
      throw new NotFoundException('User not found');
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

    if (!fiatAccount) {
      throw new NotFoundException('Active fiat account not found');
    }

    if (!paymentAccount) {
      throw new NotFoundException('Payment account not found');
    }

    if (paymentAccount.type !== paymentMethod) {
      throw new BadRequestException(
        `Payment method does not match payment account provider`,
      );
    }

    // Initialize or reset transaction limits
    await this.ensureTransactionLimitsInitialized(userId, user.type);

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
      amount: amount,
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
      fiatAccount: {
        id: fiatAccount.id,
        accountNumber: fiatAccount.accountNumber,
        accountName: fiatAccount.accountName,
      },
      paymentAccount: {
        id: paymentAccount.id,
        provider: paymentAccount.provider,
        type: paymentAccount.type,
      },
      paymentMethod,
      referenceNumber,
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
   * Reserve funds atomically - create deposit and token transactions
   *
   * This creates:
   * - DepositTransaction for fiat tracking
   * - Pending TokenTransaction
   *
   * All in a single transaction to prevent race conditions.
   */
  private async reserveFundsForMint(
    reference: string,
    validation: MintValidationResult,
  ): Promise<ReservedFunds> {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const data = {
          fiatAmount: validation.amount,
          paymentMethod: validation.paymentMethod,
          paymentAccountId: validation.paymentAccount.id,
          fiatAccountId: validation.fiatAccount.id,
          depositReference: validation.referenceNumber,
        };

        // Create deposit within the same transaction for atomicity
        const depositTransaction =
          await this.fiatTransactionService.initiateDeposit(
            validation.user.id,
            data,
            tx, // Pass transaction client for atomic operation
          );

        // Create pending token transaction
        const tokenTransaction = await tx.tokenTransaction.create({
          data: {
            walletId: validation.wallet.id,
            userId: validation.user.id,
            type: 'MINT',
            direction: 'INBOUND',
            amount: validation.amount.toString(),
            currency: 'sGHS',
            amountInUSD: null,
            exchangeRate: null,
            toAddress: validation.wallet.address,
            tokenAddress: validation.sghsConfig.contractAddress,
            tokenSymbol: 'sGHS',
            tokenDecimals: MINT_CONSTANTS.DECIMAL_PLACES,
            chainId: validation.chainConfig.chainId,
            depositId: depositTransaction.id,
            txHash: `PENDING-${reference}`,
            status: 'INITIATED',
            description: `Mint ${validation.amount.toFixed(MINT_CONSTANTS.DECIMAL_PLACES)} sGHS from GHS balance`,
            reference, // Unique reference for idempotency
            metadata: {
              chainName: validation.chainConfig.name,
              kycTier: validation.user.kycTier,
              userEmail: validation.user.email,
              depositId: depositTransaction.id,
            } as unknown as Prisma.InputJsonValue,
            initiatedAt: new Date(),
          },
        });

        return {
          tokenTransaction: {
            id: tokenTransaction.id,
            reference: tokenTransaction.reference || reference, // Ensure reference is never null
          },
        };
      },
      { timeout: MINT_CONSTANTS.TRANSACTION_TIMEOUT_MS },
    );

    return result;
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
}
