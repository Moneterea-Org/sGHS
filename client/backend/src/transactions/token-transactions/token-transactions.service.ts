import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { ChainConfigService } from 'src/accounts/wallet/config/chain-config.service';
import { TokenConfigService } from 'src/accounts/wallet/config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  FiatLedgerType,
  Prisma,
  TransactionStatus,
  TransactionType,
} from '@shared-prisma';
import { tokenMintService } from 'src/token-mint/token-mint.service';
import Web3 from 'web3';
import { LimitsService } from 'src/limits/limits.service';

interface AuditInfo {
  ipAddress: string;
  userAgent: string;
}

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
    // Initialize web3Provider with your RPC endpoint
  }

  /**
   * Mint sGHS tokens
   *
   * Flow:
   * 1. Validate user and balances
   * 2. Deduct from FiatBalance (not FiatAccount)
   * 3. Create ledger entry (SOURCE OF TRUTH)
   * 4. Mint on blockchain
   * 5. Update balances on success
   * 6. Rollback on failure
   */
  async mintSGHS(
    userId: string,
    walletId: string,
    chainId: string,
    amount: number,
    auditInfo: AuditInfo,
    idempotencyKey?: string, // Add this for proper idempotency
  ) {
    try {
      // ==========================================
      // Step 1: Validate Amount
      // ==========================================
      if (isNaN(amount) || amount <= 0) {
        throw new BadRequestException('Invalid amount');
      }

      if (amount < 1000) {
        throw new BadRequestException('Minimum mint amount is GHS 1000');
      }

      // ==========================================
      // Step 2: Get and Validate User
      // ==========================================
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
          `Account is ${user.status.toLowerCase()}`,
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

      // ==========================================
      // Step 3: Get and Validate Wallet
      // ==========================================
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

      // Validate chain
      const chainConfig = this.chainConfigService.getChain(chainId);
      if (!chainConfig) {
        throw new BadRequestException('Invalid chain');
      }

      // Check sGHS deployment
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig.contractAddress) {
        throw new BadRequestException(
          `sGHS is not deployed on ${chainConfig.name}`,
        );
      }

      // ==========================================
      // Step 4: Check FiatBalance
      // ==========================================
      const fiatBalance = user.fiatBalance;

      if (!fiatBalance) {
        throw new BadRequestException(
          'No GHS balance found. Please deposit first.',
        );
      }

      const availableBalance = fiatBalance.availableBalance.toNumber();

      if (amount > availableBalance) {
        throw new BadRequestException(
          `Insufficient GHS balance. Available: GHS ${availableBalance.toFixed(2)}, Required: GHS ${amount.toFixed(2)}`,
        );
      }

      // ==========================================
      // Step 5: Initialize or Get Transaction Limits
      // ==========================================
      let limitsTracking = user.transactionLimits;

      // CREATE if doesn't exist
      if (!limitsTracking) {
        const defaultTier = user.type === 'BUSINESS' ? 'TIER_2' : 'TIER_1';
        await this.limitsService.initializeLimits(userId, defaultTier);
        limitsTracking = await this.prisma.transactionLimits.findUnique({
          where: { userId },
        });
      }

      // NOW check if limits need reset (only after we're sure it exists)
      const now = new Date();
      let needsDailyReset = false;
      let needsMonthlyReset = false;

      if (limitsTracking) {
        needsDailyReset =
          now.getTime() - limitsTracking.lastDailyReset.getTime() >
          24 * 60 * 60 * 1000;
        needsMonthlyReset =
          now.getMonth() !== limitsTracking.lastMonthlyReset.getMonth() ||
          now.getFullYear() !== limitsTracking.lastMonthlyReset.getFullYear();
      }

      if (needsDailyReset || needsMonthlyReset) {
        limitsTracking = await this.prisma.transactionLimits.update({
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

      // ==========================================
      // Step 6: Check KYC Tier Limits
      // ==========================================
      const tierLimits = user.kycTierLimit;

      if (!tierLimits) {
        throw new BadRequestException(
          'KYC tier limits not configured. Contact support.',
        );
      }

      // Calculate remaining limits
      const remainingDaily =
        tierLimits.dailyMint.toNumber() -
        (limitsTracking?.dailyMinted?.toNumber() ?? 0);
      const remainingMonthly =
        tierLimits.monthlyMint.toNumber() -
        (limitsTracking?.monthlyMinted?.toNumber() ?? 0);

      // Validate against limits
      if (amount > tierLimits.singleMint.toNumber()) {
        throw new BadRequestException(
          `Amount exceeds single mint limit of GHS ${tierLimits.singleMint.toNumber().toFixed(2)}`,
        );
      }

      if (amount > remainingDaily) {
        throw new BadRequestException(
          `Amount exceeds daily mint limit. Available: GHS ${remainingDaily.toFixed(2)}`,
        );
      }

      if (amount > remainingMonthly) {
        throw new BadRequestException(
          `Amount exceeds monthly mint limit. Available: GHS ${remainingMonthly.toFixed(2)}`,
        );
      }

      // Generate reference
      const reference =
        idempotencyKey || `MINT-${Date.now()}-${userId.substring(0, 8)}`;

      // ==========================================
      // Step 7: IDEMPOTENCY CHECK
      // ==========================================
      const existingTx = await this.prisma.tokenTransaction.findUnique({
        where: { reference },
      });

      if (existingTx) {
        if (existingTx.status === 'COMPLETED') {
          this.logger.warn(`Duplicate mint request detected: ${reference}`);
          return existingTx;
        }

        if (existingTx.status === 'PENDING') {
          throw new ConflictException(
            'Transaction is already being processed. Please wait.',
          );
        }

        // If FAILED, allow retry
        if (existingTx.status === 'FAILED') {
          this.logger.log(`Retrying failed transaction: ${reference}`);
        }
      }

      // ==========================================
      // Step 8: Execute Transaction (ATOMIC)
      // ==========================================
      const balanceBefore = fiatBalance.availableBalance.toNumber();
      const balanceAfter = balanceBefore - amount;

      const pendingResult = await this.prisma.$transaction(
        async (tx) => {
          // Update FiatBalance with optimistic lock AND balance check
          const updatedBalance = await tx.fiatBalance.updateMany({
            where: {
              userId,
              balanceVersion: fiatBalance.balanceVersion,
              availableBalance: { gte: amount }, // Ensure sufficient balance
            },
            data: {
              availableBalance: { decrement: amount },
              balanceVersion: { increment: 1 },
            },
          });

          if (updatedBalance.count === 0) {
            throw new ConflictException(
              'Insufficient balance or concurrent modification - please retry',
            );
          }

          // Create ledger entry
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
              referenceId: reference, // Use reference temporarily
              description: `Converting GHS ${amount.toFixed(2)} to sGHS on ${chainConfig.name}`,
              status: 'POSTED',
              createdBy: userId,
            },
          });

          // Create pending token transaction
          const tokenTransaction = await tx.tokenTransaction.create({
            data: {
              walletId: wallet.id,
              userId,
              type: 'MINT',
              direction: 'INBOUND',
              amount: amount.toString(),
              currency: 'sGHS',
              amountInUSD: null,
              exchangeRate: null,
              toAddress: wallet.address,
              tokenAddress: sghsConfig.contractAddress,
              tokenSymbol: 'sGHS',
              tokenDecimals: 2,
              chainId,
              txHash: reference, // Use reference as temporary txHash
              status: 'PENDING',
              description: `Mint ${amount.toFixed(2)} sGHS from GHS balance`,
              reference, // This is unique
              metadata: {
                ledgerEntryId: ledgerEntry.id,
                chainName: chainConfig.name,
                kycTier: user.kycTier,
                userEmail: user.email,
                balanceBefore,
                balanceAfter,
              },
              initiatedAt: new Date(),
            },
          });

          // Update ledger entry with actual transaction ID
          await tx.fiatLedgerEntry.update({
            where: { id: ledgerEntry.id },
            data: { referenceId: tokenTransaction.id },
          });

          return { tokenTransaction, ledgerEntry };
        },
        { timeout: 10000 },
      );

      this.logger.log(
        `Created pending mint: ${pendingResult.tokenTransaction.id} for user ${userId}`,
      );

      // ==========================================
      // Step 9: Execute Blockchain Mint
      // ==========================================
      try {
        const mintResult = await this.tokenMintService.mintSGHS(
          userId,
          wallet.address,
          amount,
          chainId,
        );

        this.logger.log(
          `Blockchain mint successful: ${mintResult.transactionHash}`,
        );

        // ==========================================
        // Step 10: Complete Transaction (ATOMIC)
        // ==========================================
        await this.prisma.$transaction(async (tx) => {
          // Update token transaction with blockchain details
          await tx.tokenTransaction.update({
            where: { id: pendingResult.tokenTransaction.id },
            data: {
              status: 'COMPLETED',
              txHash: mintResult.transactionHash, // Now update with real txHash
              blockNumber: mintResult.blockNumber,
              blockHash: mintResult.blockHash || null,
              gasUsed: mintResult.gasUsed?.toString(),
              gasPrice: mintResult.gasPrice?.toString(),
              gasFee: mintResult.gasFee,
              confirmedAt: new Date(),
            },
          });

          // Update transaction limits using UPSERT (handles both create and update)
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

          // Update TokenBalance
          await tx.tokenBalance.update({
            where: { userId },
            data: {
              platformMinted: { increment: amount },
              netPlatformBalance: { increment: amount },
              lastTransactionAt: new Date(),
              balanceVersion: { increment: 1 },
            },
          });

          // Create token ledger entry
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
              referenceId: pendingResult.tokenTransaction.id,
              chainId,
              txHash: mintResult.transactionHash,
              blockNumber: mintResult.blockNumber,
              description: `Platform minted ${amount.toFixed(2)} sGHS`,
              status: 'POSTED',
              createdBy: userId,
            },
          });
        });

        // Get completed transaction
        const completedTransaction =
          await this.prisma.tokenTransaction.findUnique({
            where: { id: pendingResult.tokenTransaction.id },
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

        // Audit log
        await this.auditLogsService.createAuditLog({
          userId,
          action: AuditAction.SGHS_MINTED,
          description: `Minted ${amount.toFixed(2)} sGHS on ${chainConfig.name}`,
          resource: AuditResource.TRANSACTION,
          resourceId: completedTransaction!.id,
          metadata: {
            amount,
            walletAddress: wallet.address,
            txHash: mintResult.transactionHash,
            chainId,
            blockNumber: mintResult.blockNumber,
            reference,
          },
          ipAddress: auditInfo.ipAddress,
          userAgent: auditInfo.userAgent,
          status: AuditStatus.SUCCESS,
        });

        this.logger.log(
          `Successfully minted ${amount.toFixed(2)} sGHS for user ${userId}. TxHash: ${mintResult.transactionHash}`,
        );

        return completedTransaction;
      } catch (blockchainError) {
        // ==========================================
        // Step 11: Rollback on Failure
        // ==========================================
        this.logger.error(`Blockchain mint failed:`, blockchainError);

        await this.prisma.$transaction(async (tx) => {
          // Refund FiatBalance
          await tx.fiatBalance.update({
            where: { userId },
            data: {
              availableBalance: { increment: amount },
              balanceVersion: { increment: 1 },
            },
          });

          // Create reversal ledger entry
          await tx.fiatLedgerEntry.create({
            data: {
              fiatBalanceId: fiatBalance.id,
              userId,
              type: 'REVERSAL',
              amount,
              currency: 'GHS',
              direction: 'CREDIT',
              balanceBefore: balanceAfter,
              balanceAfter: balanceBefore,
              referenceType: 'FiatLedgerEntry',
              referenceId: pendingResult.ledgerEntry.id,
              description: `Reversal: Failed mint - ${blockchainError instanceof Error ? blockchainError.message : 'Unknown error'}`,
              status: 'POSTED',
              createdBy: 'SYSTEM',
              metadata: {
                originalEntryId: pendingResult.ledgerEntry.id,
                reason: 'blockchain_mint_failed',
                error:
                  blockchainError instanceof Error
                    ? blockchainError.message
                    : String(blockchainError),
              },
            },
          });

          // Update token transaction to FAILED
          await tx.tokenTransaction.update({
            where: { id: pendingResult.tokenTransaction.id },
            data: {
              status: 'FAILED',
              failedAt: new Date(),
              metadata: {
                ...(typeof pendingResult.tokenTransaction.metadata ===
                  'object' && pendingResult.tokenTransaction.metadata !== null
                  ? pendingResult.tokenTransaction.metadata
                  : {}),
                error:
                  blockchainError instanceof Error
                    ? blockchainError.message
                    : String(blockchainError),
                refunded: true,
                refundedAt: new Date().toISOString(),
              },
            },
          });
        });

        // Audit log for failure
        await this.auditLogsService.createAuditLog({
          userId,
          action: AuditAction.SGHS_MINTED,
          description: `Failed to mint ${amount.toFixed(2)} sGHS - funds refunded`,
          resource: AuditResource.TRANSACTION,
          resourceId: pendingResult.tokenTransaction.id,
          metadata: {
            amount,
            chainId,
            reference,
            error:
              blockchainError instanceof Error
                ? blockchainError.message
                : 'Unknown error',
          },
          ipAddress: auditInfo.ipAddress,
          userAgent: auditInfo.userAgent,
          status: AuditStatus.FAILED,
        });

        throw new BadRequestException(
          blockchainError instanceof Error
            ? blockchainError.message
            : 'Failed to mint sGHS. Your GHS balance has been restored.',
        );
      }
    } catch (error) {
      this.logger.error(`Error in mintSGHS:`, error);
      throw error;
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
