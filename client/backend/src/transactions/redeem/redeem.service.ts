import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RedeemStatus } from '@prisma/client';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { BurnWalletReadService } from 'src/blockchain-config/burn-wallet-read.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { PrismaService } from 'src/prisma/prisma.service';
import { LimitsService } from 'src/limits/limits.service';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';

const ERC20_TRANSFER_EVENT = 'Transfer(address,address,uint256)';
const TRANSFER_EVENT_TOPIC = ethers.id(ERC20_TRANSFER_EVENT);

@Injectable()
export class RedeemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly auditLogsService: AuditLogsService,
    private readonly limitsService: LimitsService,
    private readonly burnWalletReadService: BurnWalletReadService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Step 1: Initialize redemption - show preview to user
   */
  async initializeRedeemTransaction(
    userId: string,
    data: {
      chainId: string;
      cryptoAmount: number;
      walletId: string;
      fiatAccountId: string;
    },
  ) {
    const { chainId, cryptoAmount, walletId, fiatAccountId } = data;

    // ==========================================
    // Step 1: Validate Amount
    // ==========================================
    if (isNaN(cryptoAmount) || cryptoAmount <= 0) {
      throw new BadRequestException('Invalid amount');
    }

    // ==========================================
    // Step 2: Verify User
    // ==========================================
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        tokenBalance: true,
        kycTierLimit: true,
        transactionLimits: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new BadRequestException('Account is not active');
    }

    if (user.blacklisted) {
      throw new BadRequestException('Account is blacklisted');
    }

    if (user.kycStatus !== 'VERIFIED') {
      throw new BadRequestException(
        'KYC verification required. Please complete your verification.',
      );
    }

    // ==========================================
    // Step 3: Check Token Balance (Per-Chain)
    // ==========================================
    // Check per-chain balance for the selected chain
    const perChainBalance = await this.prisma.tokenBalancePerChain.findUnique({
      where: {
        userId_chainId: {
          userId,
          chainId,
        },
      },
    });

    const chainBalance = perChainBalance?.netPlatformBalance.toNumber() || 0;
    const aggregateBalance =
      user.tokenBalance?.netPlatformBalance.toNumber() || 0;

    // Check if user has sufficient balance on the selected chain
    if (cryptoAmount > chainBalance) {
      // If no balance on this chain, check aggregate and provide helpful message
      if (chainBalance === 0 && aggregateBalance > 0) {
        throw new BadRequestException(
          `Insufficient balance on ${chainId}. You have ${aggregateBalance} sGHS total, but none on this chain. Please select a different chain or mint on this chain first.`,
        );
      }
      throw new BadRequestException(
        `Insufficient sGHS balance on ${chainId}. Available: ${chainBalance}, Requested: ${cryptoAmount}`,
      );
    }

    // Also check aggregate balance as a safety check
    if (cryptoAmount > aggregateBalance) {
      throw new BadRequestException(
        `Insufficient sGHS balance. Available: ${aggregateBalance}, Requested: ${cryptoAmount}`,
      );
    }

    // ==========================================
    // Step 4: Initialize or Get Transaction Limits
    // ==========================================
    // LimitsService.getUserLimits() now handles initialization and resets automatically
    // No need to manually check/reset here - it's done in the service

    // ==========================================
    // Step 5: Validate Redemption Limits Using LimitsService
    // ==========================================
    // getUserLimits will automatically:
    // 1. Initialize limits if they don't exist
    // 2. Reset daily/monthly limits if needed
    // 3. Return current limits with remaining amounts
    const userLimits = (await this.limitsService.getUserLimits(userId)) as {
      singleRedemptionLimit: number;
      dailyRedemptionLimit: number;
      monthlyRedemptionLimit: number;
      dailyRedemptionRemaining: number;
      monthlyRedemptionRemaining: number;
    };

    // Validate single redemption limit
    if (cryptoAmount > userLimits.singleRedemptionLimit) {
      throw new BadRequestException(
        `Amount exceeds single redemption limit of GHS ${userLimits.singleRedemptionLimit.toFixed(2)}`,
      );
    }

    // Validate daily redemption limit
    if (cryptoAmount > userLimits.dailyRedemptionRemaining) {
      throw new BadRequestException(
        `Amount exceeds daily redemption limit. Available: GHS ${userLimits.dailyRedemptionRemaining.toFixed(2)}`,
      );
    }

    // Validate monthly redemption limit
    if (cryptoAmount > userLimits.monthlyRedemptionRemaining) {
      throw new BadRequestException(
        `Amount exceeds monthly redemption limit. Available: GHS ${userLimits.monthlyRedemptionRemaining.toFixed(2)}`,
      );
    }

    // Verify wallet
    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        isActive: true,
        isVerified: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found or not verified');
    }

    // Verify fiat account
    const fiatAccount = await this.prisma.fiatAccount.findFirst({
      where: {
        id: fiatAccountId,
        userId,
        isActive: true,
      },
    });

    if (!fiatAccount) {
      throw new NotFoundException('Fiat account not found');
    }

    // Calculate fees
    const processingFeeRate = await this.prisma.feeStructure
      .findFirst({
        where: {
          isActive: true,
        },
      })
      .then((fee) =>
        fee && typeof fee.processingFeeRate?.toNumber === 'function'
          ? fee.processingFeeRate.toNumber() / 100
          : 0.01,
      ); // Default to 1% if not set

    const processingFee = cryptoAmount * processingFeeRate;
    const fiatAmount = cryptoAmount - processingFee;

    // Get chain config
    const chainConfig = this.chainConfigService.getChain(chainId);
    if (!chainConfig) {
      throw new BadRequestException('Invalid chain');
    }

    // Return preview (don't create transaction yet)
    return {
      preview: {
        cryptoAmount,
        processingFee,
        fiatAmount,
        exchangeRate: 1, // 1 sGHS = 1 GHS
        currency: 'GHS',
      },
      details: {
        fromWallet: {
          address: wallet.address,
          label: wallet.label,
        },
        toAccount: {
          type: fiatAccount.type,
          provider: fiatAccount.provider,
          accountNumber: fiatAccount.accountNumber,
          accountName: fiatAccount.accountName,
        },
        chain: {
          chainId,
          name: chainConfig.name,
        },
      },
      fees: {
        processingFee,
        processingFeeRate: `${processingFeeRate * 100}%`,
        estimatedGasFee: 'Paid by platform',
      },
      timeline: {
        step1: 'Send sGHS to burn address',
        step2: 'Platform burns sGHS (1-24 hours)',
        step3: 'Receive GHS in your account (1-24 hours)',
        totalTime: '2-48 hours',
      },
      message:
        'Review the details carefully. Once you proceed, you will receive the burn address to send your sGHS tokens.',
    };
  }

  /**
   * Step 2: Confirm and get burn address
   */
  async confirmRedeemAndGetBurnAddress(
    userId: string,
    data: {
      chainId: string;
      cryptoAmount: number;
      walletId: string;
      fiatAccountId: string;
    },
  ) {
    const { chainId, cryptoAmount, walletId, fiatAccountId } = data;

    // Re-validate (in case balance changed)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tokenBalance: true },
    });

    const tokenBalance = user?.tokenBalance?.netPlatformBalance.toNumber() || 0;
    if (cryptoAmount > tokenBalance) {
      throw new BadRequestException(
        `Insufficient balance. Available: ${tokenBalance}`,
      );
    }

    // Get burn wallet for this chain
    const burnWalletAddress =
      await this.burnWalletReadService.getBurnWalletAddress(chainId);

    if (!burnWalletAddress) {
      throw new NotFoundException(
        `No active burn wallet found for chain ${chainId}`,
      );
    }

    // Get full burn wallet record for metadata
    const burnWallet = await this.prisma.burnWallet.findFirst({
      where: {
        chainId,
        isActive: true,
      },
    });

    // Calculate fees
    const processingFeeRate = 0.01;
    const processingFee = cryptoAmount * processingFeeRate;
    const fiatAmount = cryptoAmount - processingFee;

    // Get wallet and fiat account
    const [wallet, fiatAccount] = await Promise.all([
      this.prisma.wallet.findUnique({ where: { id: walletId } }),
      this.prisma.fiatAccount.findUnique({ where: { id: fiatAccountId } }),
    ]);

    // Create redemption transaction (INITIATED status)
    const redeemTx = await this.prisma.redeemTransaction.create({
      data: {
        userId,
        walletId,
        fiatAccountId,
        chainId,
        cryptoAmount,
        fiatAmount,
        fiatCurrency: 'GHS',
        exchangeRate: 1,
        processingFee,
        totalFee: processingFee,
        redeemMethod:
          fiatAccount?.type === 'BANK' ? 'BANK_TRANSFER' : 'MOBILE_MONEY',
        status: RedeemStatus.AWAITING_SGHS, // New status before PENDING
        description: `Redemption initiated: ${cryptoAmount} sGHS`,
        metadata: {
          userEmail: user?.email,
          userName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
          walletAddress: wallet?.address,
          fiatAccountDetails: {
            type: fiatAccount?.type,
            provider: fiatAccount?.provider,
            accountNumber: fiatAccount?.accountNumber,
            accountName: fiatAccount?.accountName,
          },
          initiatedAt: new Date().toISOString(),
        },
      },
    });

    // Get chain config
    const chainConfig = this.chainConfigService.getChain(chainId);

    return {
      redemptionId: redeemTx.id,
      status: 'INITIATED',

      burnAddress: {
        address: burnWalletAddress,
        chainId: burnWallet?.chainId || chainId,
        chainName: chainConfig?.name || 'Unknown',
        network: chainConfig?.shortName || 'unknown',
      },

      amountToSend: {
        amount: cryptoAmount,
        currency: 'sGHS',
        displayAmount: `${cryptoAmount} sGHS`,
      },

      youWillReceive: {
        amount: fiatAmount,
        currency: 'GHS',
        displayAmount: `GHS ${fiatAmount.toFixed(2)}`,
        account: {
          provider: fiatAccount?.provider,
          accountNumber: fiatAccount?.accountNumber,
          accountName: fiatAccount?.accountName,
        },
      },

      instructions: [
        `Send exactly ${cryptoAmount} sGHS to the burn address above`,
        'Make sure you are on the correct network',
        'Do not send from an exchange (use your personal wallet)',
        'Transaction will be processed within 1-24 hours after confirmation',
        'You will receive a notification once processing begins',
      ],

      warnings: [
        ' Send ONLY sGHS tokens to this address',
        ' Sending other tokens will result in permanent loss',
        ' Double-check the address before sending',
        ' Once sent, the transaction cannot be reversed',
      ],

      fees: {
        processingFee: processingFee,
        processingFeeRate: '1%',
        gasFee: 'Paid by platform',
      },

      blockExplorer: chainConfig?.blockExplorer
        ? `${chainConfig.blockExplorer}/address/${burnWalletAddress}`
        : null,

      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };
  }

  /**
   * Step 3: User confirms they sent tokens (no txHash needed)
   */
  async confirmTokensSent(userId: string, redemptionId: string) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    if (redemption.userId !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    if (redemption.status !== 'AWAITING_SGHS') {
      throw new BadRequestException(
        `Redemption is already ${redemption.status}`,
      );
    }

    // Update to AWAITING_SGHS
    await this.prisma.redeemTransaction.update({
      where: { id: redemptionId },
      data: {
        status: RedeemStatus.AWAITING_SGHS,
        metadata: {
          ...((redemption.metadata as object) || {}),
          userConfirmedSentAt: new Date().toISOString(),
        },
      },
    });

    return {
      success: true,
      message: 'Confirmation received! Waiting for blockchain detection...',
      redemptionId,
      status: 'AWAITING_SGHS',

      instructions: [
        'Your transaction is being monitored',
        'Once detected on blockchain, status will update automatically',
        'Use the check status endpoint to track progress',
      ],

      pollInterval: 10000, // Frontend should poll every 10 seconds
    };
  }

  /**
   * Check redemption status (polls blockchain for updates)
   */
  async checkRedemptionStatus(userId: string, redemptionId: string) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: {
          select: {
            address: true,
            label: true,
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
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    if (redemption.userId !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    // Get burn wallet for this chain
    const burnWalletAddress =
      await this.burnWalletReadService.getBurnWalletAddress(redemption.chainId);

    // Get full burn wallet record for metadata
    const burnWallet = burnWalletAddress
      ? await this.prisma.burnWallet.findFirst({
          where: {
            chainId: redemption.chainId,
            isActive: true,
          },
        })
      : null;

    // Status details
    const statusDetails: Record<
      string,
      {
        step: number;
        message: string;
        progress: number;
        icon: string;
        canCancel: boolean;
      }
    > = {
      AWAITING_SGHS: {
        step: 1,
        message: 'Monitoring blockchain for your transaction...',
        progress: 25,
        icon: '⏳',
        canCancel: false,
      },
      PENDING: {
        step: 2,
        message: 'Transaction confirmed! Awaiting admin approval',
        progress: 50,
        icon: '✅',
        canCancel: false,
      },
      FAILED: {
        step: 0,
        message: 'Redemption failed',
        progress: 0,
        icon: '❌',
        canCancel: false,
      },
    };

    const currentStatus: {
      step: number;
      message: string;
      progress: number;
      icon: string;
      canCancel: boolean;
    } = statusDetails[redemption.status] ?? {
      step: 0,
      message: 'Unknown status',
      progress: 0,
      icon: '❓',
      canCancel: false,
    };

    return {
      redemptionId: redemption.id,
      status: redemption.status,
      statusDetails: currentStatus,

      amounts: {
        cryptoAmount: redemption.cryptoAmount.toNumber(),
        fiatAmount: redemption.fiatAmount.toNumber(),
        processingFee: redemption.processingFee.toNumber(),
        currency: redemption.fiatCurrency,
      },

      burnAddress: burnWalletAddress
        ? {
            address: burnWalletAddress,
            chainId: redemption.chainId,
          }
        : null,

      transactions: {
        userTxHash: redemption.userTxHash || null,
        burnTxHash: redemption.burnTxHash || null,
        userBlockNumber: redemption.userTxBlockNumber || null,
        burnBlockNumber: redemption.burnBlockNumber || null,
      },

      timeline: {
        initiated: redemption.createdAt,
        userConfirmed:
          redemption.metadata &&
          typeof redemption.metadata === 'object' &&
          !('message' in redemption.metadata)
            ? (redemption.metadata as { userConfirmedSentAt?: string })[
                'userConfirmedSentAt'
              ] || null
            : null,
        tokensReceived: redemption.receivedAt,
        approved: redemption.approvedAt,
        burned: redemption.burnedAt,
        completed: redemption.completedAt,
        failed: redemption.failedAt,
      },

      wallet: redemption.wallet,
      fiatAccount: redemption.fiatAccount,

      payout:
        redemption.status === 'COMPLETED'
          ? {
              amount: redemption.fiatAmount.toNumber(),
              currency: redemption.fiatCurrency,
              reference: redemption.payoutReference,
              date: redemption.payoutDate,
            }
          : null,

      // Should frontend continue polling?
      shouldPoll: ['AWAITING_SGHS'].includes(redemption.status),
      pollInterval: 10000, // 10 seconds

      nextAction: this.getNextAction(redemption.status),
    };
  }

  /**
   * Helper: Get next action message
   */
  private getNextAction(status: string): string {
    const actions = {
      INITIATED: 'Send your sGHS tokens to the burn address',
      AWAITING_SGHS: 'Wait for blockchain confirmation (1-5 minutes)',
      PENDING: 'Wait for admin to review and burn tokens (1-24 hours)',
      BURNING: 'Admin is burning tokens on blockchain (1-5 minutes)',
      BURNED: 'Wait for admin to process payout (1-24 hours)',
      COMPLETED: 'Redemption complete! Check your account',
      FAILED: 'Contact support for assistance',
      REJECTED: 'Contact support for more information',
    };

    const action = actions[status] as string | undefined;
    return typeof action === 'string' ? action : 'Unknown status';
  }

  /**
   * Cancel initiated redemption
   */
  async cancelInitiatedRedemption(
    userId: string,
    redemptionId: string,
    reason?: string,
  ) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    if (redemption.userId !== userId) {
      throw new ForbiddenException('Not authorized to cancel this redemption');
    }

    // Only allow cancellation of INITIATED status (before user sends tokens)
    if (redemption.status !== 'AWAITING_SGHS') {
      throw new BadRequestException(
        `Cannot cancel redemption with status: ${redemption.status}. Only INITIATED redemptions can be cancelled.`,
      );
    }

    // Delete the redemption record
    await this.prisma.redeemTransaction.delete({
      where: { id: redemptionId },
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.REDEMPTION_CANCELLED,
      description: `User cancelled redemption before sending tokens: ${redemption.cryptoAmount.toString()} sGHS`,
      resource: AuditResource.REDEMPTION,
      resourceId: redemptionId,
      status: AuditStatus.SUCCESS,
      metadata: {
        reason: reason || 'User cancelled',
        cryptoAmount: redemption.cryptoAmount.toNumber(),
        chainId: redemption.chainId,
      },
      ipAddress: '',
      userAgent: '',
    });

    return {
      success: true,
      message: 'Redemption cancelled successfully',
      redemptionId,
    };
  }

  /**
   * USER: Get their redemptions
   */
  async getUserRedemptions(userId: string, status?: RedeemStatus) {
    const where: {
      userId: string;
      status?: RedeemStatus;
    } = { userId };
    if (status && typeof status === 'string') {
      where.status = status;
    }

    const redemptions = await this.prisma.redeemTransaction.findMany({
      where,
      include: {
        wallet: { select: { address: true } },
        fiatAccount: {
          select: {
            type: true,
            provider: true,
            accountNumber: true,
            accountName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      redemptions: redemptions.map((r) => ({
        id: r.id,
        status: r.status,
        cryptoAmount: r.cryptoAmount.toNumber(),
        fiatAmount: r.fiatAmount.toNumber(),
        processingFee: r.processingFee.toNumber(),
        currency: r.fiatCurrency,
        wallet:
          r.wallet &&
          typeof r.wallet === 'object' &&
          !(r.wallet instanceof Error) &&
          'address' in r.wallet
            ? { address: (r.wallet as { address: string }).address }
            : null,
        fiatAccount:
          r.fiatAccount &&
          typeof r.fiatAccount === 'object' &&
          !(r.fiatAccount instanceof Error) &&
          'type' in r.fiatAccount &&
          'provider' in r.fiatAccount &&
          'accountNumber' in r.fiatAccount &&
          'accountName' in r.fiatAccount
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
        burnTxHash: r.burnTxHash,
        payoutReference: r.payoutReference,
        receivedAt: r.receivedAt,
        burnedAt: r.burnedAt,
        completedAt: r.completedAt,
        createdAt: r.createdAt,
      })),
    };
  }

  /**
   * Verify user's redemption transaction by providing transaction hash
   * Uses ON-CHAIN verification as the single source of truth
   */
  async verifyRedemptionTransaction(
    userId: string,
    redemptionId: string,
    txHash: string,
  ) {
    // Validate transaction hash format
    if (!txHash || !txHash.match(/^0x[a-fA-F0-9]{64}$/)) {
      throw new BadRequestException(
        'Invalid transaction hash format. Must be 64 hex characters starting with 0x',
      );
    }

    // Find redemption and verify ownership
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: { select: { address: true } },
      },
    });

    if (!redemption) {
      throw new NotFoundException('Redemption not found');
    }

    if (redemption.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to verify this redemption',
      );
    }

    // Only allow verification for AWAITING_SGHS status
    if (redemption.status !== RedeemStatus.AWAITING_SGHS) {
      throw new BadRequestException(
        `Cannot verify transaction for redemption with status ${redemption.status}. ` +
          `Only redemptions with status AWAITING_SGHS can be verified.`,
      );
    }

    // Get burn wallet address for this chain
    const burnWalletAddress =
      await this.burnWalletReadService.getBurnWalletAddress(redemption.chainId);

    if (!burnWalletAddress) {
      throw new BadRequestException(
        `No active burn wallet found for chain ${redemption.chainId}`,
      );
    }

    // Get chain configuration and RPC URL
    const chain = this.chainConfigService.getChain(redemption.chainId);
    if (!chain) {
      throw new BadRequestException(
        `Chain ${redemption.chainId} not configured`,
      );
    }

    const rpcUrl =
      chain.rpcUrls && chain.rpcUrls.length > 0
        ? chain.rpcUrls[0]
        : chain.rpcUrl;

    // Get token configuration for correct decimals
    const tokenConfig = this.tokenConfigService.getSGHSConfig(
      redemption.chainId,
    );
    const decimals = tokenConfig.decimals;

    // ON-CHAIN VERIFICATION - Single source of truth
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    try {
      // Get transaction receipt from blockchain
      const receipt = await provider.getTransactionReceipt(txHash);

      if (!receipt) {
        throw new BadRequestException(
          'Transaction not found on blockchain. Please ensure the transaction is confirmed.',
        );
      }

      if (receipt.status !== 1) {
        throw new BadRequestException(
          'Transaction failed on blockchain. Please check the transaction and try again.',
        );
      }

      // Parse logs to find Transfer event
      let transferFound = false;
      let actualFrom: string | null = null;
      let actualTo: string | null = null;
      let actualAmount: bigint | null = null;

      // Create interface for proper event decoding
      const iface = new ethers.Interface([
        'event Transfer(address indexed from, address indexed to, uint256 value)',
      ]);

      for (const log of receipt.logs) {
        // Check if this is a Transfer event
        if (log.topics[0] === TRANSFER_EVENT_TOPIC) {
          try {
            // Use Interface.parseLog for proper decoding
            const parsedLog = iface.parseLog({
              topics: [...log.topics],
              data: log.data,
            });

            if (!parsedLog) continue;

            const from = parsedLog.args[0] as string;
            const to = parsedLog.args[1] as string;
            const amount = parsedLog.args[2] as bigint;

            actualFrom = from;
            actualTo = to;
            actualAmount = amount;

            // Check if this transfer matches our redemption
            const expectedFrom = redemption.wallet?.address?.toLowerCase();
            const expectedTo = burnWalletAddress.toLowerCase();
            const expectedAmount = ethers.parseUnits(
              redemption.cryptoAmount.toString(),
              decimals,
            );

            if (
              from.toLowerCase() === expectedFrom &&
              to.toLowerCase() === expectedTo
            ) {
              // Check amount with small tolerance (0.01 sGHS)
              const tolerance = ethers.parseUnits('0.01', decimals);
              const diff =
                amount > expectedAmount
                  ? amount - expectedAmount
                  : expectedAmount - amount;

              if (diff <= tolerance) {
                transferFound = true;
                break;
              }
            }
          } catch {
            // Skip invalid logs
            continue;
          }
        }
      }

      if (!transferFound) {
        const errorDetails: string[] = [];

        if (actualFrom && actualTo && actualAmount !== null) {
          const expectedAmount = ethers.parseUnits(
            redemption.cryptoAmount.toString(),
            decimals,
          );
          errorDetails.push(
            `Found transfer from ${actualFrom} to ${actualTo} with amount ${ethers.formatUnits(actualAmount, decimals)} sGHS (${actualAmount.toString()} wei)`,
          );
          errorDetails.push(
            `Expected: from ${redemption.wallet?.address} to ${burnWalletAddress} with amount ${redemption.cryptoAmount.toString()} sGHS (${expectedAmount.toString()} wei)`,
          );
        } else {
          errorDetails.push('No matching Transfer event found in transaction');
        }

        throw new BadRequestException(
          `Transaction does not match redemption details. ${errorDetails.join('. ')}`,
        );
      }

      // SUCCESS - Update redemption status to PENDING
      const updatedRedemption = await this.prisma.redeemTransaction.update({
        where: { id: redemptionId },
        data: {
          status: RedeemStatus.PENDING,
          userTxHash: txHash,
          userTxBlockNumber: receipt.blockNumber,
          receivedAt: new Date(),
          metadata: {
            ...(typeof redemption.metadata === 'object' &&
            redemption.metadata !== null
              ? redemption.metadata
              : {}),
            userProvidedTxHash: true,
            txHashProvidedAt: new Date().toISOString(),
            verifiedOnChain: true,
            verifiedAt: new Date().toISOString(),
            blockNumber: receipt.blockNumber,
            transactionHash: txHash,
          },
        },
      });

      // Log audit trail
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.REDEEM_INITIATED,
        description: `User verified redemption on-chain with tx hash: ${txHash.slice(0, 10)}... - Status updated to PENDING`,
        resource: AuditResource.REDEMPTION,
        resourceId: redemptionId,
        status: AuditStatus.SUCCESS,
        ipAddress: 'client-app',
        userAgent: 'client-app',
        metadata: {
          txHash,
          redemptionId,
          chainId: redemption.chainId,
          blockNumber: receipt.blockNumber,
          from: actualFrom,
          to: actualTo,
          amount: actualAmount ? ethers.formatUnits(actualAmount, 18) : null,
          verifiedOnChain: true,
        },
      });

      return {
        success: true,
        message:
          'Transaction verified successfully on blockchain! Your redemption status has been updated to PENDING.',
        redemptionId,
        txHash,
        blockNumber: receipt.blockNumber,
        status: updatedRedemption.status,
        verified: true,
      };
    } catch (error) {
      // Log failed verification attempt
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.REDEEM_INITIATED,
        description: `Failed to verify redemption on-chain: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resource: AuditResource.REDEMPTION,
        resourceId: redemptionId,
        status: AuditStatus.FAILED,
        ipAddress: 'client-app',
        userAgent: 'client-app',
        metadata: {
          txHash,
          redemptionId,
          chainId: redemption.chainId,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new BadRequestException(
        `Failed to verify transaction on blockchain: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
