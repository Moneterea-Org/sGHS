import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RedeemStatus } from '../../../prisma/generated';
import { ChainConfigService } from 'src/accounts/wallet/config/chain-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { PrismaService } from 'src/prisma/prisma.service';
import { LimitsService } from 'src/limits/limits.service';

@Injectable()
export class RedeemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly auditLogsService: AuditLogsService,
    private readonly limitsService: LimitsService,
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
    // Step 3: Check Token Balance
    // ==========================================
    const tokenBalance = user.tokenBalance?.netPlatformBalance.toNumber() || 0;
    if (cryptoAmount > tokenBalance) {
      throw new BadRequestException(
        `Insufficient sGHS balance. Available: ${tokenBalance}, Requested: ${cryptoAmount}`,
      );
    }

    // ==========================================
    // Step 4: Initialize or Get Transaction Limits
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
    // Step 5: Validate Redemption Limits Using LimitsService
    // ==========================================
    // After initialization/reset, getUserLimits will return the proper structure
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
   * Get platform burn wallet addresses for users
   */
  async getBurnWalletAddresses() {
    const burnWallets = await this.prisma.burnWallet.findMany({
      where: {
        isActive: true,
      },
      select: {
        chainId: true,
        chainName: true,
        address: true,
      },
      orderBy: {
        chainName: 'asc',
      },
    });

    return burnWallets.map((wallet) => ({
      chainId: wallet.chainId,
      chainName: wallet.chainName,
      address: wallet.address,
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
    const burnWallet = await this.prisma.burnWallet.findFirst({
      where: {
        chainId,
        isActive: true,
      },
    });

    if (!burnWallet) {
      throw new NotFoundException(
        `No active burn wallet found for chain ${chainId}`,
      );
    }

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
        address: burnWallet.address,
        chainId: burnWallet.chainId,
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
        ? `${chainConfig.blockExplorer}/address/${burnWallet.address}`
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
    const burnWallet = await this.prisma.burnWallet.findFirst({
      where: {
        chainId: redemption.chainId,
        isActive: true,
      },
    });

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

      burnAddress: burnWallet
        ? {
            address: burnWallet.address,
            chainId: burnWallet.chainId,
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
}
