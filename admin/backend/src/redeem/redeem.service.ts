import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import {
  AuditSeverity,
  AuditStatus,
} from 'src/auditlogs/constants/audit-severity';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { ChainConfigService } from 'src/wallet/chain-config.service';
import { TokenConfigService } from 'src/wallet/config/token-config.service';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import * as crypto from 'crypto';
import { AddBurnWalletDto } from './dto/burn-wallet.dto';
import { Decimal } from '@prisma/client/runtime/library';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';

@Injectable()
export class RedeemService {
  private readonly logger = new Logger(RedeemService.name);
  private providers: Map<string, ethers.Provider> = new Map();
  private sghsContracts: Map<string, ethers.Contract> = new Map();
  private burnWallets: Map<string, ethers.Wallet> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
  ) {
    void this.initializeBurnWallets();
  }

  /**
   * Initialize burn wallets and start monitoring
   */
  private async initializeBurnWallets() {
    const chains = this.chainConfigService.getActiveChains();

    for (const chain of chains) {
      try {
        const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
        this.providers.set(chain.chainId, provider);

        // Get platform burn wallet
        const burnWalletRecord = await this.prisma.burnWallet.findFirst({
          where: {
            chainId: chain.chainId,
            isActive: true,
          },
        });

        if (!burnWalletRecord) {
          this.logger.warn(
            `No burn wallet configured for chain ${chain.chainId}`,
          );
          continue;
        }

        // Decrypt private key
        const privateKey = this.decryptPrivateKey(
          burnWalletRecord.encryptedPrivateKey,
          burnWalletRecord.keyVersion,
        );
        if (!privateKey) {
          this.logger.error(
            `Failed to decrypt burn wallet for chain ${chain.chainId}`,
          );
          return;
        }

        // Create wallet instance for burning
        const wallet = new ethers.Wallet(privateKey, provider);
        this.burnWallets.set(chain.chainId, wallet);

        // Setup sGHS contract connected to burn wallet
        const sghsConfig = this.tokenConfigService.getSGHSConfig(chain.chainId);
        if (sghsConfig?.contractAddress) {
          const contract = new ethers.Contract(
            sghsConfig.contractAddress,
            [
              'function transfer(address to, uint256 amount) returns (bool)',
              'function balanceOf(address account) view returns (uint256)',
              'event Transfer(address indexed from, address indexed to, uint256 value)',
            ],
            wallet,
          );
          this.sghsContracts.set(chain.chainId, contract);
        }

        this.logger.log(
          `Burn wallet initialized: ${chain.name} - ${wallet.address}`,
        );

        // Start monitoring
        void this.monitorBurnWallet(chain.chainId, wallet.address);
      } catch {
        this.logger.error(`Failed to initialize ${chain.name}:`);
      }
    }
  }

  /**
   * Get platform burn wallet addresses for users
   */
  async getBurnWalletAddresses() {
    const burnWallets = await this.prisma.burnWallet.findMany({
      select: {
        chainId: true,
        chainName: true,
        address: true,
        id: true,
        isActive: true,
      },
      orderBy: {
        chainName: 'asc',
      },
    });

    return burnWallets.map((wallet) => ({
      walletId: wallet.id,
      chainId: wallet.chainId,
      chainName: wallet.chainName,
      address: wallet.address,
      isActive: wallet.isActive,
      qrCode: `ethereum:${wallet.address}`,
      instructions: [
        `Send sGHS to this address on ${wallet.chainName}`,
        'Only send sGHS tokens - no other tokens',
        'Send from your verified wallet',
        'We will process your redemption within 1-3 business days',
      ],
    }));
  }

  /**
   * Monitor burn wallet for incoming sGHS
   */
  private async monitorBurnWallet(chainId: string, burnWalletAddress: string) {
    const contract = this.sghsContracts.get(chainId);
    if (!contract) return;

    // Listen for Transfer events TO burn wallet
    const filter = contract.filters.Transfer(null, burnWalletAddress);

    await contract.on(
      filter,
      (from: string, to: string, value: bigint, event: ethers.EventLog) => {
        void (async () => {
          try {
            await this.handleIncomingSGHS({
              chainId,
              from,
              to,
              value: value.toString(),
              txHash: event.transactionHash,
              blockNumber: event.blockNumber,
            });
          } catch (error) {
            this.logger.error('Error handling incoming sGHS:', error);
          }
        })();
      },
    );

    this.logger.log(
      `Monitoring burn wallet on ${chainId}: ${burnWalletAddress}`,
    );
  }

  /**
   * Step 1: User sends sGHS to burn wallet (handled by blockchain listener)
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
      const userWallet = await this.prisma.wallet.findUnique({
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

        await tx.tokenBalance.update({
          where: { userId: user.id },
          data: {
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
            chainId: event.chainId,
            txHash: event.txHash,
            blockNumber: event.blockNumber,
            description: `Redemption: ${amount} sGHS sent to burn wallet`,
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
      const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

      // Deduct TokenBalance
      await tx.tokenBalance.update({
        where: { userId },
        data: {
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
          chainId: redemption!.chainId,
          txHash,
          blockNumber,
          description: `Redemption confirmed: ${amount} sGHS sent to burn wallet`,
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
    });
  }

  /**
   * * ADMIN: Add a burn wallet to accept redemptions
   */
  async addBurnWallet(
    data: AddBurnWalletDto,
    staffId: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // 1. Validate chain
      const chain = this.chainConfigService.getChain(data.chainId);
      if (!chain) {
        throw new BadRequestException(`Invalid chain ID: ${data.chainId}`);
      }

      // 2. Validate wallet address
      if (!ethers.isAddress(String(data.address))) {
        throw new BadRequestException(
          `Invalid wallet address: ${String(data.address)}`,
        );
      }

      // 3. Validate private key format
      const privateKey = data.privateKey.startsWith('0x')
        ? data.privateKey
        : `0x${data.privateKey}`;

      // 4. Create wallet and verify it matches address
      let wallet: ethers.Wallet;
      try {
        wallet = new ethers.Wallet(privateKey);
      } catch (error) {
        throw new BadRequestException(
          'Invalid private key format' +
            (error instanceof Error ? `: ${error.message}` : ''),
        );
      }

      if (wallet.address.toLowerCase() !== data.address.toLowerCase()) {
        throw new BadRequestException(
          'Private key does not match the wallet address',
        );
      }

      // 5. Check if burn wallet already exists for this chain
      const existingWallet = await this.prisma.burnWallet.findFirst({
        where: {
          chainId: data.chainId,
          isActive: true,
        },
      });

      if (existingWallet) {
        throw new BadRequestException(
          `Active burn wallet already exists for chain ${chain.name}. Deactivate it first.`,
        );
      }

      // 6. Check if this address is already registered
      const duplicateAddress = await this.prisma.burnWallet.findFirst({
        where: {
          address: data.address.toLowerCase(),
        },
      });

      if (duplicateAddress) {
        throw new BadRequestException(
          `This wallet address is already registered as a burn wallet`,
        );
      }

      // 7. Encrypt private key
      const keyVersion = 1; // Increment this when rotating encryption keys
      const encryptedPrivateKey = this.encryptPrivateKey(
        privateKey,
        keyVersion,
      );

      // 8. Create platform wallet record
      const burnWallet = await this.prisma.burnWallet.create({
        data: {
          chainId: data.chainId,
          chainName: chain.name,
          address: data.address.toLowerCase(),
          encryptedPrivateKey,
          keyVersion,
          isActive: true,
          purpose: `Burn wallet for ${chain.name} - receives sGHS for redemptions`,
          totalReceived: 0,
          totalBurned: 0,
        },
      });

      // 9. Audit log
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.BURN_WALLET_ADDED,
        description: `Added burn wallet for ${chain.name}: ${data.address}`,
        resource: 'PLATFORM_WALLET',
        resourceId: burnWallet.id,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        severity: AuditSeverity.HIGH,
        metadata: {
          chainId: data.chainId,
          chainName: chain.name,
          address: data.address,
          type: 'BURN',
        },
      });

      this.logger.log(
        `✅ Burn wallet added for ${chain.name}: ${burnWallet.address} by staff ${staffId}`,
      );

      // 10. Initialize this wallet in the monitoring service
      await this.initializeSingleBurnWallet(data.chainId);

      return {
        success: true,
        message: `Burn wallet added successfully for ${chain.name}`,
        wallet: {
          id: burnWallet.id,
          chainId: burnWallet.chainId,
          chainName: burnWallet.chainName,
          address: burnWallet.address,
          isActive: burnWallet.isActive,
        },
      };
    } catch (error) {
      this.logger.error('Failed to add burn wallet:', error);

      // Audit log for failure
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.BURN_WALLET_ADDED,
        description: `Failed to add burn wallet: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resource: 'PLATFORM_WALLET',
        resourceId: '',
        status: AuditStatus.FAILED,
        ipAddress,
        userAgent,
        metadata: {
          chainId: data.chainId,
          address: data.address,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });

      throw error;
    }
  }

  /**
   * Deactivate burn wallet
   */
  async toggleBurnWalletStatus(
    walletId: string,
    staffId: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const wallet = await this.prisma.burnWallet.findUnique({
      where: { id: walletId },
    });

    if (!wallet) {
      throw new NotFoundException('Burn wallet not found');
    }

    // Toggle wallet status between active/inactive
    await this.prisma.burnWallet.update({
      where: { id: walletId },
      data: { isActive: !wallet.isActive },
    });

    if (!wallet.isActive) {
      // Stop monitoring
      this.burnWallets.delete(wallet.chainId);
      this.sghsContracts.delete(wallet.chainId);
    }

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.BURN_WALLET_DEACTIVATED,
      description: `Deactivated burn wallet: ${wallet.address}`,
      resource: AuditResource.PLATFORM_WALLET,
      resourceId: walletId,
      status: AuditStatus.SUCCESS,
      ipAddress,
      userAgent,
      severity: AuditSeverity.MEDIUM,
    });

    return {
      success: true,
      message: 'Burn wallet deactivated successfully',
    };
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
   * Check burn wallet balance
   */
  async checkBurnWalletBalance(chainId: string) {
    const contract = this.sghsContracts.get(chainId);
    const wallet = this.burnWallets.get(chainId);

    if (!contract || !wallet) {
      throw new NotFoundException(`Burn wallet not found for chain ${chainId}`);
    }

    const balance: bigint = (await contract.balanceOf(
      wallet.address,
    )) as bigint;
    const formattedBalance = ethers.formatUnits(balance, 2);

    return {
      chainId,
      address: wallet.address,
      balance: parseFloat(formattedBalance),
      balanceRaw: balance.toString(),
    };
  }

  /**
   * ADMIN: Get all pending redemptions
   */
  async getPendingRedemptions(options?: { limit?: number; offset?: number }) {
    const { limit = 50, offset = 0 } = options || {};

    const [redemptions, total] = await Promise.all([
      this.prisma.redeemTransaction.findMany({
        where: {
          status: 'PENDING',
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

    if (redeem.status !== 'PENDING') {
      throw new BadRequestException(
        `Cannot confirm redemption with status: ${redeem.status}`,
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

          await tx.tokenBalance.update({
            where: { userId: redeem.userId },
            data: {
              platformBurned: { decrement: amount }, // Reverse burn
              netPlatformBalance: { increment: amount }, // Restore balance
              balanceVersion: { increment: 1 },
            },
          });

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
              chainId: redeem.chainId,
              description: `Redemption rejected - tokens restored`,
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

      // Get burn wallet and contract
      const contract = this.sghsContracts.get(redeem.chainId);
      const burnWallet = this.burnWallets.get(redeem.chainId);

      if (!contract || !burnWallet) {
        throw new Error(
          `Burn wallet not available for chain ${redeem.chainId}`,
        );
      }

      const amountInSmallestUnit = ethers.parseUnits(
        redeem.cryptoAmount.toString(),
        2, // 2 decimals for pesewas
      );

      this.logger.log(
        `Burning ${redeem.cryptoAmount.toString()} sGHS on chain ${redeem.chainId}...`,
      );

      // Call burn() instead of transfer() - as transfer to zero address still keeps record of tokens
      // And doesnt reduce total supply
      const burnTx = (await contract.burn(
        amountInSmallestUnit,
      )) as ethers.TransactionResponse;

      this.logger.log(`Burn transaction sent: ${burnTx.hash}`);

      // Wait for confirmation
      const receipt = await burnTx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error('Burn transaction failed');
      }

      const gasFee = receipt.gasPrice
        ? parseFloat(ethers.formatEther(receipt.gasUsed * receipt.gasPrice))
        : 0;

      this.logger.log(
        `✅ Burn successful! Block: ${receipt.blockNumber}, Gas: ${gasFee}`,
      );

      // ==========================================
      // Update ledger entry to POSTED
      // ==========================================
      await this.prisma.$transaction(async (tx) => {
        // Update redemption to BURNED
        await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'BURNED',
            burnTxHash: burnTx.hash,
            burnBlockNumber: receipt.blockNumber,
            burnBlockHash: receipt.blockHash,
            burnedAt: new Date(),
            gasFee,
            totalFee: redeem.processingFee.toNumber() + gasFee,
            metadata: {
              ...((redeem.metadata as object) || {}),
              burnTxHash: burnTx.hash,
              burnBlockNumber: receipt.blockNumber,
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
            txHash: burnTx.hash,
            blockNumber: receipt.blockNumber,
            metadata: {
              burnTxHash: burnTx.hash,
              burnBlockNumber: receipt.blockNumber,
              gasFee,
            },
          },
        });

        // Update platform wallet
        await tx.burnWallet.updateMany({
          where: { chainId: redeem.chainId },
          data: {
            totalBurned: { increment: redeem.cryptoAmount.toNumber() },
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
          burnTxHash: burnTx.hash,
          blockNumber: receipt.blockNumber,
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
        burnTxHash: burnTx.hash,
        blockExplorer: this.getExplorerUrl(burnTx.hash, redeem.chainId),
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
      // Refund on burn failure
      // ==========================================
      await this.prisma.$transaction(async (tx) => {
        const amount = redeem.cryptoAmount.toNumber();

        // Refund TokenBalance
        const tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId: redeem.userId },
        });

        if (tokenBalance) {
          const tokenBalanceBefore = tokenBalance.netPlatformBalance.toNumber();

          await tx.tokenBalance.update({
            where: { userId: redeem.userId },
            data: {
              platformBurned: { decrement: amount },
              netPlatformBalance: { increment: amount },
              balanceVersion: { increment: 1 },
            },
          });

          // Create reversal entry
          await tx.tokenLedgerEntry.create({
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
              chainId: redeem.chainId,
              description: `Burn failed - tokens restored`,
              status: 'POSTED',
              createdBy: 'SYSTEM',
              metadata: {
                burnError:
                  error instanceof Error ? error.message : 'Burn failed',
                originalRedeemId: redeemId,
              },
            },
          });

          // Mark original entry as FAILED
          await tx.tokenLedgerEntry.updateMany({
            where: {
              referenceId: redeemId,
              status: 'PENDING',
            },
            data: {
              status: 'FAILED',
            },
          });
        }

        // Update redemption
        await tx.redeemTransaction.update({
          where: { id: redeemId },
          data: {
            status: 'FAILED',
            failedAt: new Date(),
            failureReason:
              error instanceof Error ? error.message : 'Burn failed',
            metadata: {
              ...((redeem.metadata as object) || {}),
              burnError: error instanceof Error ? error.message : 'Unknown',
              tokensRefunded: true,
            },
          },
        });
      });

      throw error;
    }
  }

  /**
   * Step 3: Admin completes payout
   * Don't create FiatLedgerEntry (user never had GHS balance to debit)
   */
  async completeRedemption(
    redeemId: string,
    staffId: string,
    data: {
      payoutReference: string;
      payoutDate?: Date;
      notes?: string;
    },
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const redeem = await this.prisma.redeemTransaction.findUnique({
      where: { id: redeemId },
      include: { user: true },
    });

    if (!redeem) {
      throw new NotFoundException('Redemption not found');
    }

    if (redeem.status !== 'BURNED') {
      throw new BadRequestException(
        `Cannot complete redemption with status: ${redeem.status}. Must be BURNED first.`,
      );
    }

    // Mark as completed
    const completed = await this.prisma.redeemTransaction.update({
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

    // ==========================================
    // REMOVED: FiatLedgerEntry creation
    // Reason: User redeemed tokens → cash, no fiat balance involved
    // ==========================================

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.REDEEM_COMPLETED,
      description: `Redemption completed: ${redeem.fiatAmount.toString()} GHS sent to user`,
      resource: 'REDEEM',
      resourceId: redeemId,
      status: AuditStatus.SUCCESS,
      ipAddress: ipAddress,
      userAgent: userAgent,
      metadata: {
        targetUserId: redeem.userId,
        amount: redeem.fiatAmount.toNumber(),
        payoutReference: data.payoutReference,
      },
    });

    this.logger.log(
      `Redemption ${redeemId} completed. User received ${redeem.fiatAmount.toString()} GHS`,
    );

    return {
      success: true,
      message: 'Redemption completed successfully',
      redeemId: completed.id,
      user: {
        email: redeem.user.email,
        name: `${redeem.user.firstName || ''} ${redeem.user.lastName || ''}`.trim(),
      },
      amount: completed.fiatAmount.toNumber(),
      payoutReference: data.payoutReference,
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
    const chain = this.chainConfigService.getChain(redemption.chainId);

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

  /**
   * Encrypt private key before storing
   */
  private encryptPrivateKey(privateKey: string, version: number): string {
    try {
      const encryptionKey = this.getEncryptionKey(version);

      // Using AES-256-GCM encryption
      const algorithm = 'aes-256-gcm';
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(algorithm, encryptionKey, iv);

      let encrypted = cipher.update(privateKey, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      const authTag = cipher.getAuthTag();

      // Combine IV + AuthTag + Encrypted data
      const combined =
        iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;

      return combined;
    } catch (error) {
      this.logger.error('Encryption failed:', error);
      throw new Error('Failed to encrypt private key');
    }
  }

  /**
   * Decrypt private key when needed
   */
  private decryptPrivateKey(encrypted: string, version: number): string {
    try {
      const encryptionKey = this.getEncryptionKey(version);

      // Split the combined string
      const parts = encrypted.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted format');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const authTag = Buffer.from(parts[1], 'hex');
      const encryptedData = parts[2];

      // Decrypt
      const algorithm = 'aes-256-gcm';
      const decipher = crypto.createDecipheriv(algorithm, encryptionKey, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      this.logger.error('Decryption failed:', error);
      throw new Error('Failed to decrypt private key');
    }
  }

  /**
   * Get encryption key from environment
   */
  private getEncryptionKey(version: number): Buffer {
    const key = process.env[`ENCRYPTION_KEY_V${version}`]; // eg. ENCRYPTION_KEY_V1

    if (!key) {
      throw new Error(
        `Encryption key version ${version} not found in environment`,
      );
    }

    // Key should be 32 bytes for AES-256
    return crypto.scryptSync(key, 'salt', 32);
  }

  /**
   * Initialize a single burn wallet for monitoring
   */
  private async initializeSingleBurnWallet(chainId: string) {
    try {
      const chain = this.chainConfigService.getChain(chainId);
      if (!chain) return;

      const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
      this.providers.set(chainId, provider);

      const burnWalletRecord = await this.prisma.burnWallet.findFirst({
        where: {
          chainId,
          isActive: true,
        },
      });

      if (!burnWalletRecord) return;

      // Decrypt private key
      const privateKey = this.decryptPrivateKey(
        burnWalletRecord.encryptedPrivateKey,
        burnWalletRecord.keyVersion,
      );

      // Create wallet instance
      const wallet = new ethers.Wallet(privateKey, provider);
      this.burnWallets.set(chainId, wallet);

      // Setup sGHS contract
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (sghsConfig?.contractAddress) {
        const contract = new ethers.Contract(
          sghsConfig.contractAddress,
          [
            'function transfer(address to, uint256 amount) returns (bool)',
            'function balanceOf(address account) view returns (uint256)',
            'event Transfer(address indexed from, address indexed to, uint256 value)',
          ],
          wallet,
        );
        this.sghsContracts.set(chainId, contract);
      }

      // Start monitoring
      await this.monitorBurnWallet(chainId, wallet.address);

      this.logger.log(
        `Burn wallet initialized and monitoring started: ${chain.name} - ${wallet.address}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to initialize burn wallet for ${chainId}:`,
        error,
      );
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
}
