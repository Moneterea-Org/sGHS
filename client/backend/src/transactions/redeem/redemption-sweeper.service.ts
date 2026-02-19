import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { HdWalletService } from 'src/blockchain-config/hd-wallet.service';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { RedeemStatus, AddressStatus } from '@prisma/client';

@Injectable()
export class RedemptionSweeperService {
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
   */
  private async checkAddressForIncomingTokens(addr: {
    id: string;
    redemptionId: string;
    chainId: string;
    address: string;
    derivationPath: string;
    expectedAmount: bigint;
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

      if (balance > 0n) {
        this.logger.log(
          `Detected ${ethers.formatUnits(balance, decimals)} sGHS at address ${addr.address}`,
        );

        // Find the transfer transaction
        const txHash = await this.findTransferTransaction(
          provider,
          addr.address,
          tokenConfig.contractAddress || ethers.ZeroAddress,
          balance,
          decimals,
        );

        // Update redemption address status
        await this.prisma.redemptionAddress.update({
          where: { id: addr.id },
          data: {
            status: AddressStatus.RECEIVED,
            receivedAmount: ethers.formatUnits(balance, decimals),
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
            cryptoAmount: ethers.formatUnits(balance, decimals),
            metadata: {
              detectedOnChain: true,
              detectedAt: new Date().toISOString(),
              actualAmount: ethers.formatUnits(balance, decimals),
            },
          },
        });

        this.logger.log(
          `Redemption ${addr.redemptionId} marked as SGHS_RECEIVED`,
        );
      }
    } catch (error) {
      this.logger.error(`Error checking address ${addr.address}: ${error}`);
    }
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
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async sweepReceivedTokens() {
    if (!this.hdWalletService.isAvailable()) {
      return;
    }

    const receivedAddresses = await this.prisma.redemptionAddress.findMany({
      where: {
        status: AddressStatus.RECEIVED,
        receivedAmount: { not: null },
      },
    });

    if (receivedAddresses.length === 0) {
      return;
    }

    this.logger.log(`Sweeping ${receivedAddresses.length} received addresses`);

    for (const addr of receivedAddresses) {
      await this.sweepAddressTokens(addr);
    }
  }

  /**
   * Sweep tokens from a specific address to main vault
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

    const amount = BigInt(addr.receivedAmount.toString());
    if (amount <= 0n) {
      return;
    }

    // Sweep tokens
    const result = await this.hdWalletService.sweepTokens(
      addr.chainId,
      addr.address,
      addr.derivationPath,
      amount,
    );

    if (result) {
      // Update address status
      await this.prisma.redemptionAddress.update({
        where: { id: addr.id },
        data: {
          status: AddressStatus.SWEPT,
          sweptAt: new Date(),
          sweepTxHash: result.txHash,
        },
      });

      // Update redemption status
      await this.prisma.redeemTransaction.update({
        where: { id: addr.redemptionId },
        data: {
          status: RedeemStatus.BURNING,
          burnTxHash: result.txHash,
        },
      });

      this.logger.log(
        `Swept tokens from ${addr.address} to vault. Tx: ${result.txHash}`,
      );
    }
  }
}
