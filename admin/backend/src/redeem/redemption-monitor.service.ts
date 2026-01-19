import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { TokenBurnService } from 'src/blockchain-config/token-burn.service';
import { ethers } from 'ethers';
import { Prisma } from '@prisma/client/client';

// ERC-20 Transfer event ABI (minimal ABI for event queries)
const ERC20_TRANSFER_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
] as const;

@Injectable()
export class RedemptionMonitorService {
  private readonly logger = new Logger(RedemptionMonitorService.name);
  private readonly MAX_BLOCKS_TO_CHECK = 20000;
  private readonly MAX_BLOCK_RANGE_PER_QUERY = 50;
  private readonly PROCESSING_REDEMPTIONS = new Set<string>();
  private readonly RATE_LIMIT_DELAY_MS = 8000;
  private readonly RATE_LIMITED_REDEMPTIONS = new Map<string, number>();
  private readonly RATE_LIMIT_COOLDOWN_MS = 180000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly tokenBurnService: TokenBurnService,
  ) {}

  @Cron('*/30 * * * * *')
  async checkPendingRedemptions() {
    try {
      const pendingRedemptions = await this.prisma.redeemTransaction.findMany({
        where: {
          status: 'AWAITING_SGHS',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          wallet: {
            select: {
              address: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
        take: 50,
      });

      if (pendingRedemptions.length === 0) {
        return;
      }

      this.logger.log(
        `Checking ${pendingRedemptions.length} AWAITING_SGHS redemptions`,
      );

      for (const redemption of pendingRedemptions) {
        await this.checkSingleRedemption(redemption);
        await new Promise((resolve) =>
          setTimeout(resolve, this.RATE_LIMIT_DELAY_MS),
        );
      }
    } catch (error: unknown) {
      // Handle database connection errors gracefully
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P1001'
      ) {
        this.logger.warn(
          'Cannot connect to database. Database may be paused or unreachable. Will retry in next cycle.',
        );
        return;
      }

      // Handle case where table doesn't exist yet (migrations not run)
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error.code === 'P2021' ||
          (typeof error === 'object' &&
            'message' in error &&
            typeof error.message === 'string' &&
            error.message.includes('does not exist')))
      ) {
        this.logger.warn(
          'RedeemTransaction table does not exist. Please run database migrations: npx prisma migrate deploy',
        );
        return;
      }
      this.logger.error('Error in checkPendingRedemptions cron job:', error);
    }
  }

  private async queryEventsWithRetry(
    contract: ethers.Contract,
    filter: ethers.ContractEventName | ethers.EventFilter,
    fromBlock: number,
    toBlock: number,
    redemptionId: string,
    maxRetries: number = 3,
  ): Promise<ethers.Log[]> {
    const blockRange = toBlock - fromBlock;

    if (blockRange <= this.MAX_BLOCK_RANGE_PER_QUERY) {
      return this.queryEventsWithRetryHelper(
        contract,
        filter,
        fromBlock,
        toBlock,
        redemptionId,
        maxRetries,
      );
    }

    const chunks: Array<{ from: number; to: number }> = [];
    for (
      let start = fromBlock;
      start <= toBlock;
      start += this.MAX_BLOCK_RANGE_PER_QUERY
    ) {
      const end = Math.min(start + this.MAX_BLOCK_RANGE_PER_QUERY - 1, toBlock);
      chunks.push({ from: start, to: end });
    }

    this.logger.debug(
      `Splitting query for redemption ${redemptionId} into ${chunks.length} chunks (${blockRange} blocks total)`,
    );

    const allEvents: ethers.Log[] = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      try {
        const events = await this.queryEventsWithRetryHelper(
          contract,
          filter,
          chunk.from,
          chunk.to,
          redemptionId,
          maxRetries,
        );
        allEvents.push(...events);

        if (i < chunks.length - 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, this.RATE_LIMIT_DELAY_MS),
          );
        }
      } catch (error) {
        this.logger.warn(
          `Failed to query chunk ${i + 1}/${chunks.length} for redemption ${redemptionId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    return allEvents;
  }

  private async queryEventsWithRetryHelper(
    contract: ethers.Contract,
    filter: ethers.ContractEventName | ethers.EventFilter,
    fromBlock: number,
    toBlock: number,
    redemptionId: string,
    maxRetries: number = 3,
  ): Promise<ethers.Log[]> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const events = await contract.queryFilter(
          filter as ethers.ContractEventName,
          fromBlock,
          toBlock,
        );
        return events;
      } catch (error: unknown) {
        lastError = error instanceof Error ? error : new Error(String(error));
        const err = error as {
          code?: string | number;
          message?: string;
          value?: unknown;
        };
        const isRateLimit =
          err?.code === 'BAD_DATA' ||
          err?.code === -32005 ||
          (typeof err?.message === 'string' &&
            err.message.includes('rate limit'));
        if (isRateLimit) {
          if (attempt < maxRetries - 1) {
            const delayMs = Math.pow(2, attempt + 1) * 5000;
            this.logger.warn(
              `Rate limit hit for redemption ${redemptionId} (attempt ${attempt + 1}/${maxRetries}). Retrying in ${delayMs / 1000}s...`,
            );
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            continue;
          } else {
            this.RATE_LIMITED_REDEMPTIONS.set(redemptionId, Date.now());
            this.logger.warn(
              `Rate limit exhausted for redemption ${redemptionId} after ${maxRetries} attempts. Will skip for ${this.RATE_LIMIT_COOLDOWN_MS / 1000}s and retry in next cycle.`,
            );
            const rateLimitError = new Error(
              `Rate limit exceeded for redemption ${redemptionId}. Will retry in next cycle.`,
            ) as Error & { isRateLimit: boolean };
            rateLimitError.isRateLimit = true;
            throw rateLimitError;
          }
        }

        throw error;
      }
    }

    throw lastError || new Error('Failed to query events after retries');
  }

  private async checkSingleRedemption(
    redemption: Prisma.RedeemTransactionGetPayload<{
      include: {
        wallet: { select: { address: true } };
        user: { select: { id: true; email: true } };
      };
    }>,
  ) {
    const redemptionId = redemption.id;

    if (this.PROCESSING_REDEMPTIONS.has(redemptionId)) {
      return;
    }

    this.PROCESSING_REDEMPTIONS.add(redemptionId);

    try {
      const chainId = redemption.chainId;
      const expectedAmount = redemption.cryptoAmount.toNumber();
      const userWalletAddress = redemption.wallet.address.toLowerCase();

      const burnWalletAddress =
        await this.tokenBurnService.getBurnWalletAddress(chainId);
      if (!burnWalletAddress) {
        this.logger.warn(
          `No active burn wallet found for chain ${chainId}, skipping redemption ${redemptionId}. Please configure a burn wallet for this chain.`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      const burnWalletAddressLower = burnWalletAddress.toLowerCase();

      if (userWalletAddress === burnWalletAddressLower) {
        this.logger.error(
          `CRITICAL: Burn wallet address (${burnWalletAddressLower}) is the same as user wallet address (${userWalletAddress}) for redemption ${redemptionId} on chain ${chainId}. This is a configuration error!`,
        );
        this.logger.error(
          `   Please check the burn wallet configuration for chain ${chainId}. The burn wallet should be a different address from user wallets.`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      const chain = await this.chainConfigService.getChain(chainId);
      if (!chain) {
        this.logger.warn(
          `Chain ${chainId} not found, skipping redemption ${redemptionId}`,
        );
        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
        return;
      }

      let rpcUrl = chain.rpcUrl;
      if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 0) {
        const alternativeRpc =
          chain.rpcUrls.find((url) => url !== chain.rpcUrl) || chain.rpcUrl;
        if (alternativeRpc !== chain.rpcUrl) {
          this.logger.log(
            `Using alternative RPC URL for BSC testnet: ${alternativeRpc}`,
          );
          rpcUrl = alternativeRpc;
        }
      }

      this.logger.log(
        `Creating provider for chain ${chainId} (${chain.name}) using RPC: ${rpcUrl}`,
      );

      let provider = new ethers.JsonRpcProvider(
        rpcUrl,
        {
          name: chain.name,
          chainId: parseInt(chainId, 10),
        },
        {
          staticNetwork: true,
        },
      );

      let contract = this.tokenBurnService.getSGHSContract(chainId);
      if (!contract) {
        const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
        if (!sghsConfig?.contractAddress) {
          this.logger.warn(
            `No sGHS contract address configured for chain ${chainId}, skipping redemption ${redemptionId}`,
          );
          this.PROCESSING_REDEMPTIONS.delete(redemptionId);
          return;
        }

        contract = new ethers.Contract(
          sghsConfig.contractAddress,
          ERC20_TRANSFER_ABI,
          provider,
        );
        this.logger.debug(
          `Created read-only contract instance for chain ${chainId} at ${sghsConfig.contractAddress}`,
        );
      }

      let currentBlock: number;
      try {
        currentBlock = await provider.getBlockNumber();
        this.logger.debug(
          `Current block for chain ${chainId}: ${currentBlock}`,
        );
      } catch (error: unknown) {
        this.logger.error(
          `Failed to get current block number for chain ${chainId} using RPC ${rpcUrl}:`,
          error instanceof Error ? error.message : String(error),
        );

        if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 1) {
          const alternativeRpc = chain.rpcUrls.find((url) => url !== rpcUrl);
          if (alternativeRpc) {
            this.logger.log(
              `Retrying with alternative RPC for BSC testnet: ${alternativeRpc}`,
            );
            provider = new ethers.JsonRpcProvider(
              alternativeRpc,
              {
                name: chain.name,
                chainId: parseInt(chainId, 10),
              },
              {
                staticNetwork: true,
              },
            );
            if (contract) {
              contract = new ethers.Contract(
                contract.target as string,
                ERC20_TRANSFER_ABI,
                provider,
              );
            }
            try {
              currentBlock = await provider.getBlockNumber();
              rpcUrl = alternativeRpc;
              this.logger.log(
                `Successfully connected to alternative RPC. Current block: ${currentBlock}`,
              );
            } catch (altError) {
              this.logger.error(
                `Alternative RPC also failed for chain ${chainId}:`,
                altError,
              );
              this.PROCESSING_REDEMPTIONS.delete(redemptionId);
              return;
            }
          } else {
            this.PROCESSING_REDEMPTIONS.delete(redemptionId);
            return;
          }
        } else {
          this.PROCESSING_REDEMPTIONS.delete(redemptionId);
          return;
        }
      }

      const redemptionAgeMs = Date.now() - redemption.createdAt.getTime();
      const redemptionAgeMinutes = redemptionAgeMs / (60 * 1000);

      let blocksPerMinute = 5;
      if (chainId === '84532' || chainId === '8453') {
        blocksPerMinute = 30;
      } else if (chainId === '56' || chainId === '97') {
        blocksPerMinute = 20;
      } else if (chainId === '1' || chainId === '11155111') {
        blocksPerMinute = 5;
      }

      const redemptionAgeBlocks = Math.floor(
        redemptionAgeMinutes * blocksPerMinute,
      );

      const isRecentRedemption = redemptionAgeMinutes < 120;
      const bufferBeforeCreation = isRecentRedemption
        ? 10 * blocksPerMinute
        : Math.min(120 * blocksPerMinute, redemptionAgeBlocks);

      const estimatedRedemptionBlock = currentBlock - redemptionAgeBlocks;

      const fromBlock = Math.max(
        0,
        estimatedRedemptionBlock - bufferBeforeCreation,
      );
      const blocksToCheck = Math.min(
        this.MAX_BLOCKS_TO_CHECK,
        currentBlock - fromBlock,
      );

      this.logger.log(
        `Block range calculation: redemptionAge=${redemptionAgeMinutes.toFixed(1)}m (~${redemptionAgeBlocks} blocks), estimatedRedemptionBlock=${estimatedRedemptionBlock}, bufferBefore=${(bufferBeforeCreation / blocksPerMinute).toFixed(1)}m (~${bufferBeforeCreation} blocks), checking blocks ${fromBlock}-${currentBlock} (${blocksToCheck} blocks)`,
      );

      this.logger.log(
        `Redemption ${redemptionId}: Created ${redemptionAgeMinutes.toFixed(1)} minutes ago (~${redemptionAgeBlocks} blocks), checking blocks ${fromBlock}-${currentBlock} (${blocksToCheck} blocks). Looking for transfer from ${userWalletAddress} to ${burnWalletAddressLower}`,
      );

      const filter = contract.filters.Transfer(
        userWalletAddress,
        burnWalletAddressLower,
      );

      this.logger.log(
        `Checking redemption ${redemptionId}: Looking for Transfer from ${userWalletAddress} to ${burnWalletAddress} on chain ${chainId} (blocks ${fromBlock}-${currentBlock}), expected amount: ${expectedAmount} sGHS`,
      );

      const events = await this.queryEventsWithRetry(
        contract,
        filter,
        fromBlock,
        currentBlock,
        redemptionId,
      );

      this.logger.log(
        `Found ${events.length} Transfer event(s) to burn wallet ${burnWalletAddress} on chain ${chainId}`,
      );

      if (Array.isArray(events) && events.length > 0) {
        events.forEach((event, index) => {
          if (
            'args' in event &&
            event.args &&
            Array.isArray(event.args) &&
            event.args.length >= 3
          ) {
            const [fromRaw, toRaw, value] = event.args as [
              unknown,
              unknown,
              unknown,
            ];
            const from =
              typeof fromRaw === 'string'
                ? fromRaw.toLowerCase()
                : typeof fromRaw === 'number' || typeof fromRaw === 'bigint'
                  ? fromRaw.toString().toLowerCase()
                  : fromRaw &&
                      typeof fromRaw === 'object' &&
                      'toString' in fromRaw &&
                      typeof (fromRaw as { toString: () => string })
                        .toString === 'function'
                    ? (fromRaw as { toString: () => string })
                        .toString()
                        .toLowerCase()
                    : '';
            const to =
              typeof toRaw === 'string'
                ? toRaw.toLowerCase()
                : typeof toRaw === 'number' || typeof toRaw === 'bigint'
                  ? toRaw.toString().toLowerCase()
                  : toRaw &&
                      typeof toRaw === 'object' &&
                      'toString' in toRaw &&
                      typeof (toRaw as { toString: () => string }).toString ===
                        'function'
                    ? (toRaw as { toString: () => string })
                        .toString()
                        .toLowerCase()
                    : '';
            const amount =
              value !== undefined && value !== null
                ? parseFloat(
                    ethers.formatUnits(
                      typeof value === 'string' ||
                        typeof value === 'number' ||
                        typeof value === 'bigint'
                        ? value.toString()
                        : typeof value === 'object' &&
                            value !== null &&
                            typeof (value as { toString: unknown }).toString ===
                              'function' &&
                            (value as { toString: () => string }).toString !==
                              Object.prototype.toString
                          ? (value as { toString: () => string }).toString()
                          : '',
                      2,
                    ),
                  )
                : 0;
            this.logger.debug(
              `  Event ${index + 1}: from=${from}, to=${to}, amount=${amount} sGHS, txHash=${event.transactionHash}`,
            );
          }
        });
      }

      const tolerance = 0.01;
      const matchingEvent = Array.isArray(events)
        ? events.find((event): event is ethers.EventLog => {
            if (
              !('args' in event) ||
              !event.args ||
              !Array.isArray(event.args) ||
              event.args.length < 3
            ) {
              return false;
            }

            if (Array.isArray(event.args) && event.args.length >= 3) {
              if (Array.isArray(event.args) && event.args.length >= 3) {
                const [fromRaw, toRaw, value] = event.args as [
                  unknown,
                  unknown,
                  unknown,
                ];
                const from =
                  typeof fromRaw === 'string'
                    ? fromRaw.toLowerCase()
                    : typeof fromRaw === 'number' || typeof fromRaw === 'bigint'
                      ? fromRaw.toString().toLowerCase()
                      : fromRaw &&
                          typeof fromRaw === 'object' &&
                          'toString' in fromRaw &&
                          typeof (fromRaw as { toString: () => string })
                            .toString === 'function'
                        ? (fromRaw as { toString: () => string })
                            .toString()
                            .toLowerCase()
                        : '';
                const to =
                  typeof toRaw === 'string'
                    ? toRaw.toLowerCase()
                    : typeof toRaw === 'number' || typeof toRaw === 'bigint'
                      ? toRaw.toString().toLowerCase()
                      : toRaw &&
                          typeof toRaw === 'object' &&
                          'toString' in toRaw &&
                          typeof (toRaw as { toString: () => string })
                            .toString === 'function'
                        ? (toRaw as { toString: () => string })
                            .toString()
                            .toLowerCase()
                        : '';

                const normalizedFrom = from?.toLowerCase();
                const normalizedTo = to?.toLowerCase();

                if (
                  normalizedFrom !== userWalletAddress ||
                  normalizedTo !== burnWalletAddressLower
                ) {
                  this.logger.debug(
                    `  Address mismatch: from=${normalizedFrom} (expected ${userWalletAddress}), to=${normalizedTo} (expected ${burnWalletAddressLower})`,
                  );
                  return false;
                }

                const amount = parseFloat(
                  ethers.formatUnits(value as ethers.BigNumberish, 2),
                );
                const amountDiff = Math.abs(amount - expectedAmount);

                if (amountDiff > tolerance) {
                  this.logger.debug(
                    `  Amount mismatch: ${amount} sGHS (expected ${expectedAmount} sGHS, diff: ${amountDiff})`,
                  );
                  return false;
                }

                return true;
              }
              return false;
            }
            return false;
          })
        : undefined;

      if (matchingEvent) {
        const txHash = matchingEvent.transactionHash;
        const blockNumber = matchingEvent.blockNumber;

        this.logger.log(
          `Found matching transaction for redemption ${redemptionId}: ${txHash} at block ${blockNumber}`,
        );

        await this.updateRedemptionToPending(
          redemptionId,
          txHash,
          blockNumber,
          redemption.user.id,
        );

        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
      } else {
        if (events.length > 0) {
          this.logger.warn(
            `Found ${events.length} transfer(s) to burn wallet but none matched redemption ${redemptionId}. Expected: from=${userWalletAddress}, amount=${expectedAmount} sGHS`,
          );
        } else {
          this.logger.debug(
            `No transfer events found for redemption ${redemptionId} in blocks ${fromBlock}-${currentBlock}`,
          );
        }

        const hoursSinceCreation =
          (Date.now() - redemption.createdAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceCreation > 24) {
          this.logger.warn(
            `Redemption ${redemptionId} has been AWAITING_SGHS for ${hoursSinceCreation.toFixed(1)} hours. User may not have sent tokens.`,
          );
        }

        this.PROCESSING_REDEMPTIONS.delete(redemptionId);
      }
    } catch (error: unknown) {
      type RpcErrorValue = { error?: { code?: number } };
      type RpcError = {
        code?: unknown;
        message?: unknown;
        value?: RpcErrorValue[];
      };

      const isRateLimit =
        typeof error === 'object' &&
        error !== null &&
        (('code' in error &&
          (error as { code?: unknown }).code === 'BAD_DATA') ||
          ('code' in error && (error as { code?: unknown }).code === -32005) ||
          ('message' in error &&
            typeof (error as { message?: unknown }).message === 'string' &&
            ((error as { message: string }).message.includes('rate limit') ||
              (error as { message: string }).message.includes(
                'Rate limit exceeded',
              ))) ||
          ('value' in error &&
            Array.isArray((error as RpcError).value) &&
            Array.isArray((error as RpcError).value) &&
            Array.isArray((error as RpcError).value)));

      if (isRateLimit) {
        this.logger.debug(
          `Rate limit encountered for redemption ${redemptionId}. Will retry in next cycle.`,
        );
      } else {
        this.logger.error(`Error checking redemption ${redemptionId}:`, error);
      }
      this.PROCESSING_REDEMPTIONS.delete(redemptionId);
    }
  }

  private async updateRedemptionToPending(
    redemptionId: string,
    txHash: string,
    blockNumber: number,
    userId: string,
  ) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const redemption = await tx.redeemTransaction.findUnique({
          where: { id: redemptionId },
        });

        if (!redemption) {
          throw new Error(`Redemption ${redemptionId} not found`);
        }

        if (redemption.status !== 'AWAITING_SGHS') {
          this.logger.warn(
            `Redemption ${redemptionId} status is ${redemption.status}, not AWAITING_SGHS. Skipping update.`,
          );
          return;
        }

        const existing = await tx.redeemTransaction.findFirst({
          where: { userTxHash: txHash },
        });

        if (existing && existing.id !== redemptionId) {
          this.logger.warn(
            `Transaction ${txHash} already processed in redemption ${existing.id}`,
          );
          return;
        }

        await tx.redeemTransaction.update({
          where: { id: redemptionId },
          data: {
            status: 'PENDING',
            userTxHash: txHash,
            userTxBlockNumber: blockNumber,
            receivedAt: new Date(),
            userTxConfirmedAt: new Date(),
            metadata: {
              ...((redemption.metadata as Prisma.JsonObject) || {}),
              detectedAt: new Date().toISOString(),
              detectionMethod: 'cron-polling',
            } as Prisma.InputJsonObject,
          },
        });

        const amount = redemption.cryptoAmount.toNumber();
        const chainId = redemption.chainId;

        let tokenBalance = await tx.tokenBalance.findUnique({
          where: { userId: redemption.userId },
        });

        if (!tokenBalance) {
          tokenBalance = await tx.tokenBalance.create({
            data: {
              userId: redemption.userId,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
            },
          });
        }

        await tx.tokenBalance.update({
          where: { userId: redemption.userId },
          data: {
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        let perChainBalance = await tx.tokenBalancePerChain.findUnique({
          where: {
            userId_chainId: {
              userId: redemption.userId,
              chainId,
            },
          },
        });

        if (!perChainBalance) {
          perChainBalance = await tx.tokenBalancePerChain.create({
            data: {
              userId: redemption.userId,
              chainId,
              tokenBalanceId: tokenBalance.id,
              platformMinted: 0,
              platformBurned: 0,
              netPlatformBalance: 0,
              balanceVersion: 0,
            },
          });
        }

        await tx.tokenBalancePerChain.update({
          where: {
            userId_chainId: {
              userId: redemption.userId,
              chainId,
            },
          },
          data: {
            platformBurned: { increment: amount },
            netPlatformBalance: { decrement: amount },
            lastTransactionAt: new Date(),
            balanceVersion: { increment: 1 },
          },
        });

        const balanceBefore = tokenBalance.netPlatformBalance.toNumber();
        await tx.tokenLedgerEntry.create({
          data: {
            tokenBalanceId: tokenBalance.id,
            userId: redemption.userId,
            type: 'BURN',
            amount,
            direction: 'DEBIT',
            balanceBefore,
            balanceAfter: balanceBefore - amount,
            referenceType: 'RedeemTransaction',
            referenceId: redemptionId,
            chainId,
            txHash,
            blockNumber,
            description: `Redemption detected: ${amount} sGHS sent to burn wallet`,
            status: 'POSTED',
            createdBy: userId,
          },
        });

        await tx.burnWallet.updateMany({
          where: { chainId },
          data: {
            totalReceived: { increment: amount },
            lastUsedAt: new Date(),
          },
        });

        this.logger.log(
          `Updated redemption ${redemptionId} to PENDING. Transaction: ${txHash}`,
        );
      });
    } catch (error) {
      this.logger.error(
        `Error updating redemption ${redemptionId} to PENDING:`,
        error,
      );
      throw error;
    }
  }

  async checkRedemptionManually(redemptionId: string): Promise<{
    found: boolean;
    txHash?: string;
    blockNumber?: number;
  }> {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: {
          select: {
            address: true,
          },
        },
      },
    });

    if (!redemption) {
      throw new Error(`Redemption ${redemptionId} not found`);
    }

    if (redemption.status !== 'AWAITING_SGHS') {
      return {
        found: false,
      };
    }

    const chainId = redemption.chainId;
    const expectedAmount = redemption.cryptoAmount.toNumber();
    const userWalletAddress = redemption.wallet.address.toLowerCase();

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      throw new Error(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    const chain = await this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new Error(`Chain ${chainId} not found`);
    }

    const provider = new ethers.JsonRpcProvider(
      chain.rpcUrl,
      {
        name: chain.name,
        chainId: parseInt(chainId, 10),
      },
      {
        staticNetwork: true,
      },
    );

    let contract = this.tokenBurnService.getSGHSContract(chainId);
    if (!contract) {
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        throw new Error(
          `No sGHS contract address configured for chain ${chainId}`,
        );
      }

      contract = new ethers.Contract(
        sghsConfig.contractAddress,
        ERC20_TRANSFER_ABI,
        provider,
      );
    }

    const currentBlock = await provider.getBlockNumber();
    const redemptionAgeMs = Date.now() - redemption.createdAt.getTime();
    const redemptionAgeMinutes = redemptionAgeMs / (60 * 1000);

    let blocksPerMinute = 5;
    if (chainId === '84532' || chainId === '8453') {
      blocksPerMinute = 30;
    } else if (chainId === '56' || chainId === '97') {
      blocksPerMinute = 20;
    } else if (chainId === '1' || chainId === '11155111') {
      blocksPerMinute = 5;
    }

    const redemptionAgeBlocks = Math.floor(
      redemptionAgeMinutes * blocksPerMinute,
    );

    const bufferBeforeCreation = 30 * blocksPerMinute;
    const bufferAfterCreation = 10 * blocksPerMinute;
    const totalBlocksToCheck = Math.min(
      2000,
      redemptionAgeBlocks + bufferBeforeCreation + bufferAfterCreation,
    );
    const fromBlock = Math.max(0, currentBlock - totalBlocksToCheck);

    this.logger.log(
      `Manual check for redemption ${redemptionId}: checking blocks ${fromBlock}-${currentBlock} (${totalBlocksToCheck} blocks, age: ${redemptionAgeMinutes.toFixed(1)}m). Looking for ${expectedAmount} sGHS from ${userWalletAddress} to ${burnWalletAddressLower}`,
    );

    let filter: ethers.ContractEventName | ethers.EventFilter;
    try {
      filter = contract.filters.Transfer(null, burnWalletAddressLower);
      this.logger.log(
        `Filter created: Transfer(null, ${burnWalletAddressLower})`,
      );
    } catch (filterError) {
      this.logger.warn(
        `Filter creation failed, will query all Transfer events: ${filterError}`,
      );
      filter = contract.filters.Transfer();
    }

    let allEvents: ethers.Log[] = [];
    try {
      allEvents = await this.queryEventsWithRetry(
        contract,
        filter,
        fromBlock,
        currentBlock,
        redemptionId,
        2,
      );
    } catch (error: unknown) {
      let errorMessage = '';
      let isRateLimit = false;

      if (typeof error === 'object' && error !== null) {
        // Check isRateLimit property
        if (
          'isRateLimit' in error &&
          (error as { isRateLimit?: unknown }).isRateLimit === true
        ) {
          isRateLimit = true;
        }
        // Check code property
        if ('code' in error) {
          const code = (error as { code?: unknown }).code;
          if (code === 'BAD_DATA' || code === -32005) {
            isRateLimit = true;
          }
        }
        // Check message property
        if (
          'message' in error &&
          typeof (error as { message?: unknown }).message === 'string'
        ) {
          errorMessage = (error as { message: string }).message;
          if (
            errorMessage.toLowerCase().includes('rate limit') ||
            errorMessage.includes('Rate limit exceeded') ||
            errorMessage.includes('rate limit exceeded') ||
            errorMessage.includes('Will retry in next cycle')
          ) {
            isRateLimit = true;
          }
        }
        // Check value property
        if (
          'value' in error &&
          Array.isArray((error as { value?: unknown }).value)
        ) {
          const valueArr = (error as { value?: unknown[] }).value;
          if (
            valueArr &&
            valueArr.length > 0 &&
            valueArr[0] &&
            typeof valueArr[0] === 'object' &&
            'error' in valueArr[0] &&
            valueArr[0] &&
            typeof (valueArr[0] as Record<string, unknown>).error ===
              'object' &&
            valueArr[0] &&
            (valueArr[0] as { error?: { code?: unknown } }).error !==
              undefined &&
            (valueArr[0] as { error?: { code?: unknown } }).error &&
            ((valueArr[0] as { error?: { code?: unknown } }).error as {
              code?: unknown;
            }) !== undefined &&
            'code' in
              ((valueArr[0] as { error?: { code?: unknown } }).error as {
                code?: unknown;
              }) &&
            (
              (valueArr[0] as { error?: { code?: unknown } }).error as {
                code?: unknown;
              }
            ).code === -32005
          ) {
            isRateLimit = true;
          }
        }
      }

      if (isRateLimit) {
        this.logger.warn(
          `Rate limit hit during manual check for redemption ${redemptionId}. Please try again later or provide a transaction hash.`,
        );
        return {
          found: false,
        };
      }
      throw error;
    }

    this.logger.log(
      `Found ${allEvents.length} Transfer event(s) to burn wallet ${burnWalletAddressLower} on chain ${chainId}`,
    );

    if (allEvents.length > 0) {
      this.logger.log(`All transfers to burn wallet (showing full addresses):`);
      allEvents.forEach((event, idx) => {
        if (
          'args' in event &&
          event.args &&
          Array.isArray(event.args) &&
          event.args.length >= 3
        ) {
          const [fromRaw, toRaw, value]: [unknown, unknown, unknown] =
            event.args as [unknown, unknown, unknown];
          const from =
            typeof fromRaw === 'string'
              ? fromRaw.toLowerCase()
              : typeof fromRaw === 'number' || typeof fromRaw === 'bigint'
                ? fromRaw.toString().toLowerCase()
                : fromRaw &&
                    typeof fromRaw === 'object' &&
                    'toString' in fromRaw &&
                    typeof (fromRaw as { toString: () => string }).toString ===
                      'function'
                  ? (fromRaw as { toString: () => string })
                      .toString()
                      .toLowerCase()
                  : '';
          const to =
            typeof toRaw === 'string'
              ? toRaw.toLowerCase()
              : typeof toRaw === 'number' || typeof toRaw === 'bigint'
                ? toRaw.toString().toLowerCase()
                : toRaw &&
                    typeof toRaw === 'object' &&
                    'toString' in toRaw &&
                    typeof (toRaw as { toString: () => string }).toString ===
                      'function'
                  ? (toRaw as { toString: () => string })
                      .toString()
                      .toLowerCase()
                  : '';
          const amount = parseFloat(
            ethers.formatUnits(value as ethers.BigNumberish, 2),
          );
          this.logger.log(
            `  ${idx + 1}. Block ${event.blockNumber}: ${amount} sGHS from ${from} to ${to}, txHash: ${event.transactionHash}`,
          );
        }
      });
    } else {
      this.logger.warn(
        `No Transfer events found to burn wallet ${burnWalletAddressLower}. This could mean:`,
      );
      this.logger.warn(`   1. Transaction hasn't been sent yet`);
      this.logger.warn(
        `   2. Transaction went to a different address (not the burn wallet)`,
      );
      this.logger.warn(
        `   3. Transaction is outside the block range (${fromBlock}-${currentBlock})`,
      );
      this.logger.warn(
        `   4. Burn wallet address mismatch - expected: ${burnWalletAddressLower}`,
      );
    }

    const tolerance = 0.01;
    const matchingEvent = allEvents.find((event): event is ethers.EventLog => {
      if (
        !('args' in event) ||
        !event.args ||
        !Array.isArray(event.args) ||
        event.args.length < 3
      ) {
        return false;
      }

      const args = event.args as unknown[];
      const fromRaw = args[0];
      const from =
        typeof fromRaw === 'string'
          ? fromRaw.toLowerCase()
          : typeof fromRaw === 'number' || typeof fromRaw === 'bigint'
            ? fromRaw.toString().toLowerCase()
            : fromRaw &&
                typeof fromRaw === 'object' &&
                'toString' in fromRaw &&
                typeof (fromRaw as { toString: () => string }).toString ===
                  'function'
              ? (fromRaw as { toString: () => string }).toString().toLowerCase()
              : '';
      const to = args[1]?.toString().toLowerCase();
      const value = args[2];

      if (to !== burnWalletAddressLower) {
        return false;
      }

      if (from !== userWalletAddress) {
        return false;
      }

      const amount = parseFloat(
        ethers.formatUnits(value as ethers.BigNumberish, 2),
      );
      const amountDiff = Math.abs(amount - expectedAmount);

      if (amountDiff > tolerance) {
        return false;
      }

      this.logger.log(
        `Found matching event! Block ${event.blockNumber}, txHash: ${event.transactionHash}`,
      );
      return true;
    });

    if (matchingEvent) {
      const txHash = matchingEvent.transactionHash;
      const blockNumber = matchingEvent.blockNumber;

      await this.updateRedemptionToPending(
        redemptionId,
        txHash,
        blockNumber,
        redemption.userId,
      );

      return {
        found: true,
        txHash,
        blockNumber,
      };
    }

    return {
      found: false,
    };
  }

  async checkSpecificTransaction(
    redemptionId: string,
    txHash: string,
  ): Promise<{
    found: boolean;
    matches: boolean;
    txHash?: string;
    blockNumber?: number;
    details?: {
      from: string;
      to: string;
      amount: number;
      expectedAmount: number;
      amountDiff: number;
    };
    error?: string;
  }> {
    const redemption = await this.prisma.redeemTransaction.findUnique({
      where: { id: redemptionId },
      include: {
        wallet: {
          select: {
            address: true,
          },
        },
      },
    });

    if (!redemption) {
      throw new Error(`Redemption ${redemptionId} not found`);
    }

    if (redemption.status !== 'AWAITING_SGHS') {
      return {
        found: false,
        matches: false,
        error: `Redemption status is ${redemption.status}, expected AWAITING_SGHS`,
      };
    }

    const chainId = redemption.chainId;
    const expectedAmount = redemption.cryptoAmount.toNumber();
    const userWalletAddress = redemption.wallet.address.toLowerCase();

    const burnWalletAddress =
      await this.tokenBurnService.getBurnWalletAddress(chainId);
    if (!burnWalletAddress) {
      throw new Error(
        `No active burn wallet found for chain ${chainId}. Please configure a burn wallet for this chain.`,
      );
    }

    const burnWalletAddressLower = burnWalletAddress.toLowerCase();

    const chain = await this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new Error(`Chain ${chainId} not found`);
    }

    const provider = new ethers.JsonRpcProvider(
      chain.rpcUrl,
      {
        name: chain.name,
        chainId: parseInt(chainId, 10),
      },
      {
        staticNetwork: true,
      },
    );

    let contract = this.tokenBurnService.getSGHSContract(chainId);
    if (!contract) {
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        throw new Error(
          `No sGHS contract address configured for chain ${chainId}`,
        );
      }

      contract = new ethers.Contract(
        sghsConfig.contractAddress,
        ERC20_TRANSFER_ABI,
        provider,
      );
    }

    try {
      const receipt = await provider.getTransactionReceipt(txHash);
      if (!receipt) {
        return {
          found: false,
          matches: false,
          error: 'Transaction not found or not yet confirmed',
        };
      }

      const blockNumber = receipt.blockNumber;
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        return {
          found: false,
          matches: false,
          error: `No sGHS contract address configured for chain ${chainId}`,
        };
      }

      const contractAddressLower = sghsConfig.contractAddress.toLowerCase();

      const transferTopic = ethers.id('Transfer(address,address,uint256)');

      const transferLogs = receipt.logs.filter((log) => {
        if (log.address.toLowerCase() !== contractAddressLower) {
          return false;
        }
        return log.topics[0] === transferTopic;
      });

      if (transferLogs.length === 0) {
        return {
          found: true,
          matches: false,
          txHash,
          blockNumber,
          error:
            'No Transfer event found in this transaction from the sGHS contract',
        };
      }

      for (const log of transferLogs) {
        try {
          const parsedLog = contract.interface.parseLog({
            topics: log.topics as string[],
            data: log.data,
          });

          if (!parsedLog || parsedLog.name !== 'Transfer') {
            continue;
          }

          const args = parsedLog.args as unknown as [unknown, unknown, unknown];
          const fromRaw = args[0];
          const from =
            typeof fromRaw === 'string'
              ? fromRaw.toLowerCase()
              : typeof fromRaw === 'number' || typeof fromRaw === 'bigint'
                ? fromRaw.toString().toLowerCase()
                : fromRaw &&
                    typeof fromRaw === 'object' &&
                    'toString' in fromRaw &&
                    typeof (fromRaw as { toString: () => string }).toString ===
                      'function'
                  ? (fromRaw as { toString: () => string })
                      .toString()
                      .toLowerCase()
                  : '';
          const to = args[1]?.toString().toLowerCase();
          const value = args[2];
          const amount = parseFloat(
            ethers.formatUnits(value as ethers.BigNumberish, 2),
          );

          const tolerance = 0.01;
          const amountDiff = Math.abs(amount - expectedAmount);
          const fromMatches = from === userWalletAddress;
          const toMatches = to === burnWalletAddressLower;
          const amountMatches = amountDiff <= tolerance;

          const isSelfTransferFromBurnWallet =
            from === burnWalletAddressLower && to === burnWalletAddressLower;
          const isFromBurnWallet = from === burnWalletAddressLower;

          const matches =
            (fromMatches || isFromBurnWallet) && toMatches && amountMatches;

          if (isSelfTransferFromBurnWallet) {
            this.logger.warn(
              `Self-transfer detected for redemption ${redemptionId}: Transaction ${txHash} is from burn wallet to burn wallet (testing scenario). Amount: ${amount} sGHS, Expected: ${expectedAmount} sGHS`,
            );
          } else if (isFromBurnWallet) {
            this.logger.warn(
              `Transfer from burn wallet detected for redemption ${redemptionId}: Transaction ${txHash} is from burn wallet (testing scenario). Expected from user wallet: ${userWalletAddress}`,
            );
          }

          this.logger.log(
            `Transaction ${txHash} check for redemption ${redemptionId}: from=${fromMatches || isFromBurnWallet} (${from} vs ${userWalletAddress}), to=${toMatches} (${to} vs ${burnWalletAddressLower}), amount=${amountMatches} (${amount} vs ${expectedAmount}, diff=${amountDiff})`,
          );

          if (matches) {
            await this.updateRedemptionToPending(
              redemptionId,
              txHash,
              blockNumber,
              redemption.userId,
            );

            return {
              found: true,
              matches: true,
              txHash,
              blockNumber,
              details: {
                from: from || '',
                to: to || '',
                amount,
                expectedAmount,
                amountDiff,
              },
            };
          }

          return {
            found: true,
            matches: false,
            txHash,
            blockNumber,
            details: {
              from: from || '',
              to: to || '',
              amount,
              expectedAmount,
              amountDiff,
            },
            error: `Mismatch: from=${fromMatches || isFromBurnWallet} (found: ${from}, expected: ${userWalletAddress}${isFromBurnWallet ? ' [testing: from burn wallet]' : ''}), to=${toMatches} (found: ${to}, expected: ${burnWalletAddressLower}), amount=${amountMatches}`,
          };
        } catch (parseError) {
          this.logger.warn(
            `Error parsing Transfer event from transaction ${txHash}:`,
            parseError,
          );
          continue;
        }
      }

      return {
        found: true,
        matches: false,
        txHash,
        blockNumber,
        error: 'Transfer events found but none matched the redemption criteria',
      };
    } catch (error: unknown) {
      this.logger.error(`Error checking transaction ${txHash}:`, error);
      let errorMessage = 'Error checking transaction';
      if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof (error as { message?: unknown }).message === 'string'
      ) {
        errorMessage = (error as { message: string }).message;
      }
      return {
        found: false,
        matches: false,
        txHash,
        error: errorMessage,
      };
    }
  }
}
