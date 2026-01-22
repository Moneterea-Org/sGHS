import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import {
  AuditStatus,
  AuditSeverity,
} from 'src/auditlogs/constants/audit-severity';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';

export interface BurnResult {
  transactionHash: string;
  blockNumber: number;
  blockHash: string;
  gasUsed: bigint;
  gasPrice: bigint;
  gasFee: string;
  status: 'success' | 'failed';
  amount: string;
}

@Injectable()
export class TokenBurnService implements OnModuleInit {
  private readonly logger = new Logger(TokenBurnService.name);
  private providers: Map<string, ethers.Provider> = new Map();
  private sghsContracts: Map<string, ethers.Contract> = new Map();
  private burnWallets: Map<string, ethers.Wallet> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly auditLogsService: AuditLogsService,
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    // Initial attempt
    await this.initializeBurnWallets();

    // Retry after 5 seconds if initialization failed
    // This handles cases where ChainConfigService isn't ready yet
    setTimeout(() => {
      void (async () => {
        try {
          // Check if any wallets failed to initialize
          const burnWallets = await this.prisma.burnWallet.findMany({
            where: { isActive: true },
            select: { chainId: true, chainName: true },
          });

          for (const wallet of burnWallets) {
            // Only reinitialize if not already initialized
            if (!this.burnWallets.has(wallet.chainId)) {
              this.logger.log(
                `Retrying initialization for ${wallet.chainName} (${wallet.chainId})`,
              );
              await this.initializeSingleBurnWallet(wallet.chainId);
            }
          }
        } catch (error) {
          this.logger.error('Retry initialization failed:', error);
        }
      })();
    }, 5000);
  }

  /**
   * Initialize burn wallets for all active burn wallets in database
   * This ensures we initialize burn wallets even if their chain is not in active chains list
   */
  private async initializeBurnWallets() {
    try {
      // Get all active burn wallets from database
      const burnWallets = await this.prisma.burnWallet.findMany({
        where: {
          isActive: true,
        },
        select: {
          chainId: true,
          chainName: true,
          address: true,
        },
      });

      if (burnWallets.length === 0) {
        this.logger.warn('No active burn wallets found in database');
        return;
      }

      this.logger.log(
        `Found ${burnWallets.length} active burn wallet(s) to initialize`,
      );

      for (const burnWallet of burnWallets) {
        try {
          await this.initializeSingleBurnWallet(burnWallet.chainId);
        } catch (error) {
          this.logger.error(
            `Failed to initialize burn wallet for ${burnWallet.chainName} (${burnWallet.chainId}):`,
            error,
          );
        }
      }
    } catch (error: unknown) {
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
          'BurnWallet table does not exist. Please run database migrations: npx prisma migrate deploy',
        );
        return;
      }
      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Initialize a single burn wallet for a chain
   */
  async initializeSingleBurnWallet(chainId: string) {
    // Declare chain outside try block so it's accessible in catch block
    const chain = await this.chainConfigService.getChain(chainId);

    try {
      if (!chain) {
        this.logger.warn(`Chain ${chainId} not found`);
        return;
      }

      const provider = new ethers.JsonRpcProvider(
        chain.rpcUrl,
        {
          name: chain.name,
          chainId: parseInt(chainId, 10),
        },
        {
          staticNetwork: true, // Prevent automatic network detection spam
        },
      );
      this.providers.set(chainId, provider);

      // Get platform burn wallet
      const burnWalletRecord = await this.prisma.burnWallet.findFirst({
        where: {
          chainId,
          isActive: true,
        },
      });

      if (!burnWalletRecord) {
        this.logger.warn(`No burn wallet configured for chain ${chainId}`);
        return;
      }

      // Get private key from environment variable
      // Try chainId first, then chainName as fallback
      const privateKey = this.getPrivateKeyFromEnv(chainId, chain.name);
      if (!privateKey) {
        const chainNameKey = chain.name
          .toUpperCase()
          .replace(/\s+/g, '_')
          .replace(/[^A-Z0-9_]/g, '');
        this.logger.error(
          `No private key found in environment for chain ${chainId} (${chain.name}). ` +
            `Expected one of: BURN_WALLET_PRIVATE_KEY_${chainId} or BURN_WALLET_PRIVATE_KEY_${chainNameKey}`,
        );
        this.logger.error(
          `To fix: Add the private key to your .env file as: BURN_WALLET_PRIVATE_KEY_${chainId}=<your_private_key>`,
        );
        this.logger.error(
          `Then call: POST /api/staff/blockchain-config/burn-wallets/${burnWalletRecord.id}/reinitialize`,
        );
        return;
      }

      // Create wallet instance for burning
      let wallet: ethers.Wallet;
      try {
        wallet = new ethers.Wallet(privateKey, provider);
        // Verify the wallet address matches the database record
        if (
          wallet.address.toLowerCase() !==
          burnWalletRecord.address.toLowerCase()
        ) {
          this.logger.error(
            `Private key address mismatch for chain ${chainId}. ` +
              `Expected: ${burnWalletRecord.address}, Got: ${wallet.address}. ` +
              `The private key in the environment variable does not match the burn wallet address in the database.`,
          );
          return;
        }
        this.burnWallets.set(chainId, wallet);
        this.logger.log(
          `Wallet created for chain ${chainId}: ${wallet.address}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to create wallet from private key for chain ${chainId}:`,
          error instanceof Error ? error.message : error,
        );
        throw error; // Re-throw to be caught by outer try-catch
      }

      // Setup sGHS contract connected to burn wallet
      const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
      if (!sghsConfig?.contractAddress) {
        this.logger.error(
          `No sGHS contract address configured for chain ${chainId}. ` +
            `Please configure the contract address via the blockchain settings API.`,
        );
        // Remove wallet since we can't complete initialization
        this.burnWallets.delete(chainId);
        return;
      }

      try {
        const contract = new ethers.Contract(
          sghsConfig.contractAddress,
          [
            'function transfer(address to, uint256 amount) returns (bool)',
            'function balanceOf(address account) view returns (uint256)',
            'function burn(uint256 amount) returns (bool)',
            'function isMinter(address account) view returns (bool)',
            'function isBlacklisted(address account) view returns (bool)',
            'event Transfer(address indexed from, address indexed to, uint256 value)',
          ],
          wallet,
        );
        this.sghsContracts.set(chainId, contract);
        this.logger.log(
          `Contract instance created for chain ${chainId} at ${sghsConfig.contractAddress}`,
        );

        // Verify burn wallet is configured as minter
        try {
          const isMinter = (await contract.isMinter(wallet.address)) as boolean;
          if (!isMinter) {
            this.logger.warn(
              `Burn wallet ${wallet.address} is NOT configured as a minter on chain ${chainId}. ` +
                `Burns will fail. Please configure it using the master minter role.`,
            );
          } else {
            this.logger.log(
              `Burn wallet ${wallet.address} is configured as minter on ${chain.name}`,
            );
          }
        } catch (error) {
          this.logger.warn(
            `Failed to check minter status for burn wallet on ${chain.name}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to create contract instance for chain ${chainId}:`,
          error instanceof Error ? error.message : error,
        );
        // Remove wallet since we can't complete initialization
        this.burnWallets.delete(chainId);
        throw error; // Re-throw to be caught by outer try-catch
      }

      this.logger.log(
        `Burn wallet initialized: ${chain.name} (${chainId}) - ${wallet.address}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to initialize burn wallet for chain ${chainId} (${chain?.name || 'unknown'}):`,
        error,
      );

      // If we have a burn wallet record, provide helpful error message
      try {
        const burnWalletRecord = await this.prisma.burnWallet.findFirst({
          where: {
            chainId,
            isActive: true,
          },
        });

        if (burnWalletRecord) {
          this.logger.error(
            `To retry initialization, call: POST /api/staff/blockchain-config/burn-wallets/${burnWalletRecord.id}/reinitialize`,
          );
        }
      } catch (dbError) {
        // Ignore database errors in error handler
        this.logger.error(
          `Failed to query burn wallet for retry instructions: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`,
        );
      }
    }
  }

  /**
   * Get burn wallet address for a specific chain
   */
  async getBurnWalletAddress(chainId: string): Promise<string | null> {
    const burnWallet = await this.prisma.burnWallet.findFirst({
      where: {
        chainId,
        isActive: true,
      },
      select: {
        address: true,
      },
    });

    return burnWallet?.address || null;
  }

  /**
   * Get all active burn wallet addresses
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
   * Get burn wallet balance for a specific chain
   */
  async getBurnWalletBalance(chainId: string): Promise<{
    chainId: string;
    address: string;
    balance: number;
    balanceRaw: string;
  }> {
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
   * Get burn wallet balance by wallet ID
   */
  async getBurnWalletBalanceById(walletId: string) {
    const wallet = await this.prisma.burnWallet.findUnique({
      where: { id: walletId },
    });

    if (!wallet) {
      throw new NotFoundException('Burn wallet not found');
    }

    return this.getBurnWalletBalance(wallet.chainId);
  }

  /**
   * Burn sGHS tokens from the burn wallet
   */
  async burnTokens(chainId: string, amount: number): Promise<BurnResult> {
    const contract = this.sghsContracts.get(chainId);
    const burnWallet = this.burnWallets.get(chainId);

    if (!contract || !burnWallet) {
      // Check if burn wallet exists in database
      const burnWalletRecord = await this.prisma.burnWallet.findFirst({
        where: {
          chainId,
          isActive: true,
        },
      });

      if (!burnWalletRecord) {
        throw new NotFoundException(
          `No active burn wallet configured for chain ${chainId}. Please add a burn wallet via the API first.`,
        );
      }

      // Burn wallet exists in DB but not initialized - likely missing env var
      const chain = await this.chainConfigService.getChain(chainId);
      const privateKey = this.getPrivateKeyFromEnv(chainId, chain?.name || '');
      if (!privateKey) {
        throw new NotFoundException(
          `Burn wallet not initialized for chain ${chainId}. ` +
            `Private key not found in environment. ` +
            `Expected: BURN_WALLET_PRIVATE_KEY_${chainId} or BURN_WALLET_PRIVATE_KEY_${chain?.name?.toUpperCase().replace(/\s+/g, '_') || ''}. ` +
            `After setting the environment variable, call POST /api/staff/blockchain-config/burn-wallets/${burnWalletRecord.id}/reinitialize to initialize the wallet.`,
        );
      }

      // Private key exists but initialization failed - suggest reinitialize
      throw new NotFoundException(
        `Burn wallet not initialized for chain ${chainId}. ` +
          `The burn wallet exists in the database but failed to initialize. ` +
          `Call POST /api/staff/blockchain-config/burn-wallets/${burnWalletRecord.id}/reinitialize to retry initialization. ` +
          `Check server logs for initialization errors.`,
      );
    }

    const amountInSmallestUnit = ethers.parseUnits(
      amount.toString(),
      2, // 2 decimals for pesewas
    );

    this.logger.log(`Burning ${amount} sGHS on chain ${chainId}...`);

    try {
      // Validate burn wallet is configured as minter
      const isMinter = (await contract.isMinter(burnWallet.address)) as boolean;
      if (!isMinter) {
        throw new BadRequestException(
          `Burn wallet ${burnWallet.address} is not configured as a minter on chain ${chainId}. ` +
            `The burn() function requires the caller to be a minter. ` +
            `Please configure this wallet as a minter using the master minter role before attempting to burn. ` +
            `Use: configureMinter(${burnWallet.address}, 0) - allowance can be 0 for burn-only wallets.`,
        );
      }

      // Validate burn wallet is not blacklisted
      const isBlacklisted = (await contract.isBlacklisted(
        burnWallet.address,
      )) as boolean;
      if (isBlacklisted) {
        throw new BadRequestException(
          `Burn wallet ${burnWallet.address} is blacklisted on chain ${chainId}. ` +
            `Cannot burn tokens from a blacklisted address. Please unblacklist the address first.`,
        );
      }

      // Get proper gas fees with buffer to handle base fee fluctuations
      const provider = this.providers.get(chainId);
      if (!provider) {
        throw new BadRequestException(
          `Provider not initialized for chain ${chainId}`,
        );
      }
      const feeData = await provider.getFeeData();

      let gasOptions:
        | { maxFeePerGas: bigint; maxPriorityFeePerGas: bigint }
        | { gasPrice: bigint };
      if (
        feeData.maxFeePerGas !== null &&
        feeData.maxPriorityFeePerGas !== null
      ) {
        // EIP-1559 - add 20% buffer to maxFeePerGas
        gasOptions = {
          maxFeePerGas: (feeData.maxFeePerGas * 120n) / 100n,
          maxPriorityFeePerGas: feeData.maxPriorityFeePerGas,
        };
      } else if (feeData.gasPrice) {
        // Legacy - add 20% buffer
        gasOptions = {
          gasPrice: (feeData.gasPrice * 120n) / 100n,
        };
      } else {
        throw new BadRequestException('Unable to determine gas fees');
      }

      // Call burn() instead of transfer() - as transfer to zero address still keeps record of tokens
      // And doesn't reduce total supply
      const burnTx = (await contract.burn(
        amountInSmallestUnit,
        gasOptions,
      )) as ethers.TransactionResponse;

      this.logger.log(`Burn transaction sent: ${burnTx.hash}`);

      // Wait for confirmation
      const receipt = await burnTx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new BadRequestException('Burn transaction failed');
      }

      const gasFee = receipt.gasPrice
        ? parseFloat(ethers.formatEther(receipt.gasUsed * receipt.gasPrice))
        : 0;

      this.logger.log(
        `Burn successful! Block: ${receipt.blockNumber}, Gas: ${gasFee}`,
      );

      // Update burn wallet stats
      await this.prisma.burnWallet.updateMany({
        where: { chainId },
        data: {
          totalBurned: { increment: amount },
          lastUsedAt: new Date(),
        },
      });

      return {
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        gasUsed: receipt.gasUsed,
        gasPrice: receipt.gasPrice || 0n,
        gasFee: gasFee.toString(),
        status: 'success',
        amount: amount.toString(),
      };
    } catch (error) {
      this.logger.error('Burn failed:', error);
      throw new BadRequestException(
        `Failed to burn sGHS on blockchain: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Get burn wallet instance for a chain (for monitoring purposes)
   */
  getBurnWallet(chainId: string): ethers.Wallet | undefined {
    return this.burnWallets.get(chainId);
  }

  /**
   * Get sGHS contract instance for a chain
   */
  getSGHSContract(chainId: string): ethers.Contract | undefined {
    return this.sghsContracts.get(chainId);
  }

  /**
   * Remove burn wallet from memory (when deactivated)
   */
  removeBurnWallet(chainId: string): void {
    this.burnWallets.delete(chainId);
    this.sghsContracts.delete(chainId);
    this.providers.delete(chainId);
    this.logger.log(`Removed burn wallet for chain ${chainId}`);
  }

  /**
   * Get private key from environment variables
   * Tries multiple naming conventions:
   * 1. BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}
   * 2. BURN_WALLET_PRIVATE_KEY_{CHAIN_NAME} (uppercase, spaces replaced with underscores)
   */
  private getPrivateKeyFromEnv(
    chainId: string,
    chainName: string,
  ): string | null {
    // Try chainId first (e.g., BURN_WALLET_PRIVATE_KEY_42161)
    const keyByChainId = this.configService.get<string>(
      `BURN_WALLET_PRIVATE_KEY_${chainId}`,
    );
    if (keyByChainId) {
      return keyByChainId;
    }

    // Try chainName as fallback (e.g., BURN_WALLET_PRIVATE_KEY_ARBITRUM_ONE)
    const chainNameKey = chainName
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '');
    const keyByChainName = this.configService.get<string>(
      `BURN_WALLET_PRIVATE_KEY_${chainNameKey}`,
    );
    if (keyByChainName) {
      return keyByChainName;
    }

    return null;
  }

  /**
   * Add a burn wallet to accept redemptions
   */
  async addBurnWallet(
    data: { chainId: string; address: string; privateKey?: string },
    staffId: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // 1. Validate chain
      const chain = await this.chainConfigService.getChain(data.chainId);
      if (!chain) {
        throw new BadRequestException(`Invalid chain ID: ${data.chainId}`);
      }

      // 2. Validate wallet address
      if (!ethers.isAddress(String(data.address))) {
        throw new BadRequestException(
          `Invalid wallet address: ${String(data.address)}`,
        );
      }

      // 3. Validate private key if provided (for validation only)
      // The actual private key should be in .env file
      if (data.privateKey) {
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

      // 7. Verify private key is in environment variable
      // Note: We don't store the private key in the database
      // It should be set in .env file as BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}
      const envKeyName = `BURN_WALLET_PRIVATE_KEY_${data.chainId}`;
      const envPrivateKey = this.configService.get<string>(envKeyName);

      if (!envPrivateKey) {
        throw new BadRequestException(
          `Private key not found in environment variable: ${envKeyName}. ` +
            `Please add it to your .env file before adding the burn wallet. ` +
            `Format: ${envKeyName}=0x...`,
        );
      }

      // Verify the private key in env matches the provided address
      let envWallet: ethers.Wallet;
      try {
        envWallet = new ethers.Wallet(envPrivateKey);
      } catch (error) {
        throw new BadRequestException(
          `Invalid private key format in environment variable ${envKeyName}. ` +
            `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      if (envWallet.address.toLowerCase() !== data.address.toLowerCase()) {
        throw new BadRequestException(
          `Private key in environment variable ${envKeyName} does not match the provided address. ` +
            `Expected address: ${envWallet.address}, but got: ${data.address}. ` +
            `Please verify the private key in your .env file matches the wallet address.`,
        );
      }

      // 8. Create platform wallet record (without storing private key)
      const burnWallet = await this.prisma.burnWallet.create({
        data: {
          chainId: data.chainId,
          chainName: chain.name,
          address: data.address.toLowerCase(),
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
        `Burn wallet added for ${chain.name}: ${burnWallet.address} by staff ${staffId}`,
      );

      // 10. Initialize this wallet
      await this.initializeSingleBurnWallet(data.chainId);

      // 11. Emit event to start monitoring for this chain
      this.eventEmitter.emit('burn-wallet.added', { chainId: data.chainId });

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
   * Toggle burn wallet status (activate/deactivate)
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

    const wasActive = wallet.isActive;

    // Toggle wallet status between active/inactive
    await this.prisma.burnWallet.update({
      where: { id: walletId },
      data: { isActive: !wallet.isActive },
    });

    if (!wasActive) {
      // Reactivate - reinitialize
      await this.initializeSingleBurnWallet(wallet.chainId);
      // Emit event to start monitoring
      this.eventEmitter.emit('burn-wallet.activated', {
        chainId: wallet.chainId,
      });
    } else {
      // Deactivate - remove from memory
      this.removeBurnWallet(wallet.chainId);
      // Emit event to stop monitoring
      this.eventEmitter.emit('burn-wallet.deactivated', {
        chainId: wallet.chainId,
      });
    }

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.BURN_WALLET_DEACTIVATED,
      description: `${wasActive ? 'Deactivated' : 'Activated'} burn wallet: ${wallet.address}`,
      resource: AuditResource.PLATFORM_WALLET,
      resourceId: walletId,
      status: AuditStatus.SUCCESS,
      ipAddress,
      userAgent,
      severity: AuditSeverity.MEDIUM,
      metadata: {
        chainId: wallet.chainId,
        address: wallet.address,
        previousStatus: wasActive ? 'active' : 'inactive',
        newStatus: wasActive ? 'inactive' : 'active',
      },
    });

    return {
      success: true,
      message: `Burn wallet ${wasActive ? 'deactivated' : 'activated'} successfully`,
      wallet: {
        id: wallet.id,
        chainId: wallet.chainId,
        chainName: wallet.chainName,
        address: wallet.address,
        isActive: !wasActive,
      },
    };
  }

  /**
   * Reinitialize a specific burn wallet by wallet ID
   * Useful if the private key environment variable was added after server startup
   */
  async reinitializeBurnWallet(walletId: string): Promise<{
    success: boolean;
    message: string;
    chainId?: string;
    address?: string;
    error?: string;
    expectedEnvVar?: string;
  }> {
    try {
      const wallet = await this.prisma.burnWallet.findUnique({
        where: { id: walletId },
      });

      if (!wallet) {
        throw new NotFoundException('Burn wallet not found');
      }

      if (!wallet.isActive) {
        throw new BadRequestException(
          'Cannot reinitialize inactive burn wallet. Please activate it first.',
        );
      }

      // Get chain config to determine expected env var name
      const chain = await this.chainConfigService.getChain(wallet.chainId);
      if (!chain) {
        throw new BadRequestException(
          `Chain ${wallet.chainId} not found in configuration`,
        );
      }

      // Check if private key exists before attempting initialization
      const privateKey = this.getPrivateKeyFromEnv(wallet.chainId, chain.name);
      const chainNameKey = chain.name
        .toUpperCase()
        .replace(/\s+/g, '_')
        .replace(/[^A-Z0-9_]/g, '');

      if (!privateKey) {
        const expectedVars = [
          `BURN_WALLET_PRIVATE_KEY_${wallet.chainId}`,
          `BURN_WALLET_PRIVATE_KEY_${chainNameKey}`,
        ];
        throw new BadRequestException(
          `Private key not found in environment variables. ` +
            `Expected one of: ${expectedVars.join(' or ')}. ` +
            `Please add the private key to your .env file and restart the server or call this endpoint again.`,
        );
      }

      // Clear any existing initialization for this chain
      this.removeBurnWallet(wallet.chainId);

      // Try to initialize
      this.logger.log(
        `Attempting to reinitialize burn wallet for chain ${wallet.chainId} (${chain.name})...`,
      );
      await this.initializeSingleBurnWallet(wallet.chainId);

      // Verify it was initialized
      const isInitialized =
        this.burnWallets.has(wallet.chainId) &&
        this.sghsContracts.has(wallet.chainId);

      if (!isInitialized) {
        // Check if private key was found but initialization still failed
        const errorMsg =
          'Burn wallet initialization failed even though private key was found. ' +
          'Check server logs for detailed error messages. ' +
          'Possible causes: invalid private key format, RPC connection issues, or contract address misconfiguration.';
        this.logger.error(
          `Reinitialization failed for wallet ${walletId} on chain ${wallet.chainId}`,
        );
        throw new Error(errorMsg);
      }

      this.logger.log(
        `Successfully reinitialized burn wallet for chain ${wallet.chainId} (${chain.name})`,
      );

      return {
        success: true,
        message: `Burn wallet reinitialized successfully for chain ${wallet.chainId} (${chain.name})`,
        chainId: wallet.chainId,
        address: wallet.address,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Failed to reinitialize burn wallet ${walletId}:`,
        error,
      );

      // Try to get chain info for error message
      let expectedEnvVar: string | undefined;
      try {
        const wallet = await this.prisma.burnWallet.findUnique({
          where: { id: walletId },
          select: { chainId: true },
        });

        if (wallet) {
          const chain = await this.chainConfigService.getChain(wallet.chainId);
          if (chain) {
            const chainNameKey = chain.name
              .toUpperCase()
              .replace(/\s+/g, '_')
              .replace(/[^A-Z0-9_]/g, '');
            expectedEnvVar = `BURN_WALLET_PRIVATE_KEY_${wallet.chainId} or BURN_WALLET_PRIVATE_KEY_${chainNameKey}`;
          }
        }
      } catch (dbError) {
        // Ignore database errors in error handler
        console.error(
          `Failed to query burn wallet for expected env var: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`,
        );
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      return {
        success: false,
        message: 'Failed to reinitialize burn wallet',
        error: errorMessage,
        expectedEnvVar,
      };
    }
  }
}
