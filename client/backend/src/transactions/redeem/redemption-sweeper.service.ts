import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { HdWalletService } from 'src/blockchain-config/hd-wallet.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { RedeemStatus, AddressStatus } from '@prisma/client';

@Injectable()
export class RedemptionSweeperService implements OnModuleInit {
  private readonly logger = new Logger(RedemptionSweeperService.name);
  private readonly TRANSFER_EVENT_TOPIC = ethers.id(
    'Transfer(address,address,uint256)',
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly hdWalletService: HdWalletService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const available = this.hdWalletService.isAvailable();
    const gasFunder = this.hdWalletService.hasGasFunder();
    this.logger.log(
      `Redemption sweeper initialized. HD wallet: ${available ? 'yes' : 'no (set HD_WALLET_MNEMONIC)'}, ` +
        `gas funder: ${gasFunder ? 'yes' : 'no (set REDEMPTION_GAS_FUNDER_PRIVATE_KEY for automatic gas funding)'}`,
    );
  }

  /**
   * Monitor all pending redemption addresses
   * Runs every 30 seconds
   */
  @Cron(CronExpression.EVERY_30_SECONDS)
  async monitorPendingAddresses() {
    if (!this.hdWalletService.isAvailable()) {
      return;
    }

    const pendingAddresses = await this.hdWalletService.getPendingAddresses();

    if (pendingAddresses.length === 0) {
      return;
    }

    this.logger.log(
      `Monitoring ${pendingAddresses.length} pending redemption addresses`,
    );

    for (const addr of pendingAddresses) {
      await this.checkAddressForIncomingTokens(addr);
    }
  }

  /**
   * Check a specific address for incoming token transfers
   * Implements strict amount validation with admin review for mismatches
   */
  private async checkAddressForIncomingTokens(addr: {
    id: string;
    redemptionId: string;
    chainId: string;
    address: string;
    derivationPath: string;
    expectedAmount: string;
  }) {
    const chain = this.chainConfigService.getChain(addr.chainId);
    if (!chain) {
      this.logger.warn(
        `Chain ${addr.chainId} not found for address ${addr.address}`,
      );
      return;
    }

    const rpcUrl = chain.rpcUrls?.[0] || chain.rpcUrl;
    if (!rpcUrl) {
      return;
    }

    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const tokenConfig = this.tokenConfigService.getSGHSConfig(addr.chainId);
      const decimals = tokenConfig.decimals;

      // Get token balance
      const tokenContract = new ethers.Contract(
        tokenConfig.contractAddress || ethers.ZeroAddress,
        ['function balanceOf(address) view returns (uint256)'],
        provider,
      );

      const balance = await tokenContract.balanceOf(addr.address);

      if (balance <= 0n) {
        return;
      }

      const receivedAmount = balance;
      // expectedAmount is stored in DB as a human-readable decimal amount (e.g. "100000.00").
      // Convert to on-chain smallest units before comparing with token balanceOf result.
      const expectedAmount = ethers.parseUnits(addr.expectedAmount, decimals);

      this.logger.log(
        `Detected ${ethers.formatUnits(receivedAmount, decimals)} sGHS at address ${addr.address} ` +
          `(expected: ${ethers.formatUnits(expectedAmount, decimals)} sGHS)`,
      );

      // Calculate difference
      const tolerance = ethers.parseUnits('0.01', decimals); // 1% tolerance
      const diff =
        receivedAmount > expectedAmount
          ? receivedAmount - expectedAmount
          : expectedAmount - receivedAmount;

      const diffPercentage = Number(diff) / Number(expectedAmount);

      // Find the transfer transaction
      const txHash = await this.findTransferTransaction(
        provider,
        addr.address,
        tokenConfig.contractAddress || ethers.ZeroAddress,
        receivedAmount,
        decimals,
      );

      // Check if amount is within acceptable tolerance (1%)
      if (diff <= tolerance) {
        // Amount is within tolerance - proceed normally
        await this.processValidAmount(addr, receivedAmount, decimals, txHash);
      } else {
        // Amount mismatch - requires admin review
        await this.processAmountMismatch(
          addr,
          receivedAmount,
          expectedAmount,
          diff,
          diffPercentage,
          decimals,
          txHash,
        );
      }
    } catch (error) {
      this.logger.error(`Error checking address ${addr.address}: ${error}`);
    }
  }

  /**
   * Process a valid amount (within tolerance)
   */
  private async processValidAmount(
    addr: {
      id: string;
      redemptionId: string;
    },
    receivedAmount: bigint,
    decimals: number,
    txHash: string | null,
  ) {
    // Update redemption address status
    await this.prisma.redemptionAddress.update({
      where: { id: addr.id },
      data: {
        status: AddressStatus.RECEIVED,
        receivedAmount: ethers.formatUnits(receivedAmount, decimals),
        receivedAt: new Date(),
        txHash: txHash,
      },
    });

    // Update redemption status
    await this.prisma.redeemTransaction.update({
      where: { id: addr.redemptionId },
      data: {
        status: RedeemStatus.SGHS_RECEIVED,
        receivedAt: new Date(),
        userTxHash: txHash,
        metadata: {
          detectedOnChain: true,
          detectedAt: new Date().toISOString(),
          actualAmount: ethers.formatUnits(receivedAmount, decimals),
          amountMatch: 'EXACT',
        },
      },
    });

    this.logger.log(
      `Redemption ${addr.redemptionId} marked as SGHS_RECEIVED (amount within tolerance)`,
    );
  }

  /**
   * Process amount mismatch - requires admin review
   */
  private async processAmountMismatch(
    addr: {
      id: string;
      redemptionId: string;
      address: string;
      chainId: string;
    },
    receivedAmount: bigint,
    expectedAmount: bigint,
    difference: bigint,
    diffPercentage: number,
    decimals: number,
    txHash: string | null,
  ) {
    const isOverpayment = receivedAmount > expectedAmount;
    const mismatchType = isOverpayment ? 'OVERPAYMENT' : 'UNDERPAYMENT';

    this.logger.warn(
      `AMOUNT MISMATCH for redemption ${addr.redemptionId}: ` +
        `Received ${ethers.formatUnits(receivedAmount, decimals)} sGHS, ` +
        `expected ${ethers.formatUnits(expectedAmount, decimals)} sGHS ` +
        `(${isOverpayment ? '+' : '-'}${ethers.formatUnits(difference, decimals)} sGHS, ` +
        `${(diffPercentage * 100).toFixed(2)}% ${isOverpayment ? 'over' : 'under'})`,
    );

    const receivedAmountStr = ethers.formatUnits(receivedAmount, decimals);

    // Update redemption address: status, received amount, and align expectedAmount with actual
    // so redemption_addresses.expected_amount stays in sync with what was really received
    // (sweep and other logic use RedemptionAddress.expectedAmount from this table)
    await this.prisma.redemptionAddress.update({
      where: { id: addr.id },
      data: {
        status: AddressStatus.RECEIVED,
        receivedAmount: receivedAmountStr,
        receivedAt: new Date(),
        txHash: txHash,
        expectedAmount: receivedAmountStr,
      },
    });

    // Update redemption status to SGHS_RECEIVED but flag for admin review.
    // We set cryptoAmount to received so redeem_transactions.crypto_amount matches reality.
    await this.prisma.redeemTransaction.update({
      where: { id: addr.redemptionId },
      data: {
        status: RedeemStatus.SGHS_RECEIVED,
        receivedAt: new Date(),
        userTxHash: txHash,
        cryptoAmount: receivedAmountStr,
        metadata: {
          detectedOnChain: true,
          detectedAt: new Date().toISOString(),
          actualAmount: receivedAmountStr,
          expectedAmount: ethers.formatUnits(expectedAmount, decimals),
          difference: ethers.formatUnits(difference, decimals),
          differencePercentage: `${(diffPercentage * 100).toFixed(2)}%`,
          amountMatch: mismatchType,
          requiresAdminReview: true,
          adminActionRequired: isOverpayment
            ? 'REVIEW_OVERPAYMENT'
            : 'REVIEW_UNDERPAYMENT',
          note: isOverpayment
            ? 'User sent more than expected. Admin must decide: accept full amount or refund difference.'
            : 'User sent less than expected. Admin must decide: accept partial amount or request additional payment.',
        },
      },
    });

    // TODO: Send notification to admin dashboard
    // TODO: Create admin alert/task for review

    this.logger.log(
      `⏸️ Redemption ${addr.redemptionId} marked as SGHS_RECEIVED but flagged for admin review (${mismatchType})`,
    );
  }

  /**
   * Find the transaction that transferred tokens to the address
   */
  private async findTransferTransaction(
    provider: ethers.JsonRpcProvider,
    toAddress: string,
    tokenAddress: string,
    expectedAmount: bigint,
    decimals: number,
  ): Promise<string | null> {
    try {
      // Get the latest block
      const latestBlock = await provider.getBlockNumber();

      // Look back 100 blocks
      const fromBlock = Math.max(0, latestBlock - 100);

      // Create filter for Transfer events to this address
      const iface = new ethers.Interface([
        'event Transfer(address indexed from, address indexed to, uint256 value)',
      ]);

      // Query logs
      const logs = await provider.getLogs({
        address: tokenAddress,
        fromBlock,
        toBlock: latestBlock,
        topics: [
          this.TRANSFER_EVENT_TOPIC,
          null, // from (any)
          ethers.zeroPadValue(toAddress.toLowerCase(), 32), // to (our address)
        ],
      });

      for (const log of logs) {
        try {
          const parsedLog = iface.parseLog({
            topics: [...log.topics],
            data: log.data,
          });

          if (!parsedLog) continue;

          const amount = parsedLog.args[2] as bigint;

          // Check if amount matches (with tolerance)
          const tolerance = ethers.parseUnits('0.01', decimals);
          const diff =
            amount > expectedAmount
              ? amount - expectedAmount
              : expectedAmount - amount;

          if (diff <= tolerance) {
            return log.transactionHash;
          }
        } catch {
          continue;
        }
      }

      return null;
    } catch (error) {
      this.logger.error(`Error finding transfer transaction: ${error}`);
      return null;
    }
  }

  /**
   * Sweep tokens from received addresses to main vault
   * Runs every 5 minutes
   * Only sweeps tokens that have passed amount validation
   */
  @Cron(CronExpression.EVERY_10_SECONDS)
  async sweepReceivedTokens() {
    this.logger.log('🔍 Checking for redemptions ready for sweeping');
    if (!this.hdWalletService.isAvailable()) {
      return;
    }

    // Get redemptions that are ready for sweeping (SGHS_RECEIVED status)
    // Exclude those flagged for admin review due to amount mismatches
    const readyRedemptions = await this.prisma.redeemTransaction.findMany({
      where: {
        status: { in: [RedeemStatus.SGHS_RECEIVED, RedeemStatus.FAILED] },
        redemptionAddress: {
          status: AddressStatus.RECEIVED,
          receivedAmount: { not: null },
        },
      },
      include: {
        redemptionAddress: true,
      },
    });

    this.logger.log(
      `🔍 Found ${readyRedemptions.length} redemptions ready for sweeping`,
    );

    if (readyRedemptions.length === 0) {
      return;
    }

    this.logger.log(
      `Found ${readyRedemptions.length} redemptions ready for sweeping`,
    );

    for (const redemption of readyRedemptions) {
      const metadata = (redemption.metadata as Record<string, any>) || {};

      this.logger.log(`🔍 Metadata: ${JSON.stringify(metadata)}`);

      // Check if this redemption has an amount mismatch requiring admin review
      if (metadata.requiresAdminReview) {
        this.logger.warn(
          `⏸️ Skipping sweep for redemption ${redemption.id}: ` +
            `Amount mismatch (${metadata.amountMatch}) requires admin review first`,
        );
        continue;
      }

      if (redemption.redemptionAddress) {
        await this.sweepAddressTokens(redemption.redemptionAddress);
      }
    }
  }

  /**
   * Sweep tokens from a specific address to main vault
   * receivedAmount in DB is stored in human form (e.g. "100000.00" sGHS); ERC20 expects smallest units (2 decimals).
   */
  private async sweepAddressTokens(addr: {
    id: string;
    redemptionId: string;
    chainId: string;
    address: string;
    derivationPath: string;
    receivedAmount: { toString: () => string } | null;
  }) {
    if (!addr.receivedAmount) {
      return;
    }

    const tokenConfig = this.tokenConfigService.getSGHSConfig(addr.chainId);
    const decimals = tokenConfig.decimals;
    const receivedStr = addr.receivedAmount.toString().trim();
    if (!receivedStr) {
      return;
    }

    // Convert human amount (e.g. "100000.00") to token smallest units (e.g. 10000000n for 100000.00 sGHS with 2 decimals)
    let amount: bigint;
    try {
      amount = ethers.parseUnits(receivedStr, decimals);
    } catch {
      this.logger.error(
        `Invalid receivedAmount for redemption ${addr.redemptionId}: ${receivedStr}`,
      );
      return;
    }
    if (amount <= 0n) {
      return;
    }

    // Fund redemption address with native token for gas if we have a gas funder
    if (this.hdWalletService.hasGasFunder()) {
      const funded = await this.hdWalletService.fundRedemptionAddressForGas(
        addr.chainId,
        addr.address,
      );
      if (!funded) {
        this.logger.warn(
          `Gas funding failed for redemption ${addr.redemptionId} (${addr.address}); sweep may still be attempted`,
        );
      }
    }

    // Sweep tokens (derived wallet must have native token to pay gas)
    const result = await this.hdWalletService.sweepTokens(
      addr.chainId,
      addr.address,
      addr.derivationPath,
      amount,
    );

    if (result) {
      const sweptAt = new Date();

      // Update address status (SWEPT + sweep tx hash)
      await this.prisma.redemptionAddress.update({
        where: { id: addr.id },
        data: {
          status: AddressStatus.SWEPT,
          sweptAt,
          sweepTxHash: result.txHash,
        },
      });

      // Record sweep success on the redemption so UIs can show "Sweep completed" (status stays SGHS_RECEIVED for admin to process)
      const redemption = await this.prisma.redeemTransaction.findUnique({
        where: { id: addr.redemptionId },
        select: { metadata: true },
      });
      const existingMeta =
        (redemption?.metadata as Record<string, unknown>) || {};
      await this.prisma.redeemTransaction.update({
        where: { id: addr.redemptionId },
        data: {
          metadata: {
            ...existingMeta,
            sweepCompleted: true,
            sweepTxHash: result.txHash,
            sweepCompletedAt: sweptAt.toISOString(),
          },
        },
      });

      this.logger.log(
        `✅ Swept tokens from ${addr.address} to vault. Tx: ${result.txHash}. Redemption ${addr.redemptionId} remains SGHS_RECEIVED for admin to process.`,
      );
    } else {
      this.logger.warn(
        `Sweep failed for redemption ${addr.redemptionId} (${addr.address}). ` +
          `Check HdWalletService logs. If the error is "insufficient funds for gas", ` +
          `set REDEMPTION_GAS_FUNDER_PRIVATE_KEY and ensure the funder wallet has native token, or pre-fund the redemption address.`,
      );
    }
  }

  /**
   * Admin endpoint: Approve amount mismatch and allow sweeping
   * This should be called by admin after reviewing overpayment/underpayment
   */
  async approveAmountMismatch(
    redemptionId: string,
    adminId: string,
    action: 'ACCEPT' | 'REJECT' | 'REFUND',
  ) {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: { redemptionAddress: true },
    });

    if (!redemption) {
      throw new Error('Redemption not found');
    }

    const metadata = (redemption.metadata as Record<string, any>) || {};

    if (!metadata.requiresAdminReview) {
      throw new Error('This redemption does not require admin review');
    }

    switch (action) {
      case 'ACCEPT':
        // Admin accepts the mismatched amount
        await this.prisma.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            metadata: {
              ...metadata,
              adminReview: {
                approvedBy: adminId,
                approvedAt: new Date().toISOString(),
                action: 'ACCEPT',
                note: 'Admin approved mismatched amount',
              },
              requiresAdminReview: false,
            },
          },
        });

        this.logger.log(
          `Admin ${adminId} approved amount mismatch for redemption ${redemptionId}`,
        );

        // Now sweep will proceed on next cron run
        return {
          success: true,
          message: 'Amount accepted. Tokens will be swept automatically.',
        };

      case 'REJECT':
        // Admin rejects - redemption cancelled
        await this.prisma.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            status: RedeemStatus.REJECTED,
            metadata: {
              ...metadata,
              adminReview: {
                rejectedBy: adminId,
                rejectedAt: new Date().toISOString(),
                action: 'REJECT',
                note: 'Admin rejected due to amount mismatch',
              },
            },
          },
        });

        this.logger.log(
          `Admin ${adminId} rejected redemption ${redemptionId} due to amount mismatch`,
        );

        return { success: true, message: 'Redemption rejected.' };

      case 'REFUND':
        // For overpayments - admin will initiate refund of difference
        // This requires additional implementation for refund mechanism
        await this.prisma.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            metadata: {
              ...metadata,
              adminReview: {
                approvedBy: adminId,
                approvedAt: new Date().toISOString(),
                action: 'REFUND_REQUESTED',
                note: 'Admin approved with refund of difference',
              },
              refundRequired: true,
              refundAmount: metadata.difference,
            },
          },
        });

        this.logger.log(
          `💸 Admin ${adminId} requested refund for redemption ${redemptionId}`,
        );

        return {
          success: true,
          message: 'Refund requested. Manual refund process initiated.',
        };

      default:
        throw new Error('Invalid action');
    }
  }
}
