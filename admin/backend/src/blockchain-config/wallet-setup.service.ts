import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';
import { SetupWalletsDto, VerifyWalletsDto } from './dto/wallet-setup.dto';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import {
  AuditStatus,
  AuditSeverity,
} from 'src/auditlogs/constants/audit-severity';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { AuditLogMetadata } from 'src/@types/auditlogs/audit-log.type';

export interface WalletStatus {
  address: string;
  isMinter: boolean;
  allowance: string;
  canMint: boolean;
  canBurn: boolean;
}

export interface ChainWalletStatus {
  chainId: string;
  chainName: string;
  isTestnet: boolean;
  contractAddress: string | null;
  masterMinter: string | null;
  burnWallet: WalletStatus | null;
}

export interface SetupWalletsResult {
  success: boolean;
  message: string;
  chainId: string;
  burnWallet: {
    id: string;
    address: string;
    isMinter: boolean;
    allowance: string;
    isActive: boolean;
  };
}

const TOKEN_ABI = [
  'function masterMinter() external view returns (address)',
  'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
  'function removeMinter(address minter) external returns (bool)',
  'function isMinter(address account) external view returns (bool)',
  'function minterAllowance(address minter) external view returns (uint256)',
  'function owner() external view returns (address)',
];

@Injectable()
export class WalletSetupService {
  private readonly logger = new Logger(WalletSetupService.name);
  private readonly providers: Map<string, ethers.Provider> = new Map();

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly auditLogsService: AuditLogsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private getProvider(chainId: string): ethers.Provider {
    const cached = this.providers.get(chainId);
    if (cached) {
      return cached;
    }

    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${chainId} not found`);
    }

    // For BSC testnet (chain 97), prefer reliable official RPC endpoints
    let rpcUrl = chain.rpcUrl;
    if (chainId === '97' && chain.rpcUrls && chain.rpcUrls.length > 0) {
      // Prefer official Binance RPC endpoints over third-party providers
      const preferredRpcs = [
        'https://data-seed-prebsc-1-s1.binance.org:8545',
        'https://data-seed-prebsc-2-s1.binance.org:8545',
        'https://data-seed-prebsc-1-s2.binance.org:8545',
      ];

      // Check if any preferred RPC is in the configured URLs
      const preferredRpc = preferredRpcs.find(
        (preferred) =>
          chain.rpcUrls?.includes(preferred) || chain.rpcUrl === preferred,
      );

      if (preferredRpc) {
        rpcUrl = preferredRpc;
        this.logger.log(
          `Using preferred Binance RPC for BSC testnet: ${rpcUrl}`,
        );
      } else if (chain.rpcUrls.length > 0) {
        // Fallback to first available RPC URL
        rpcUrl = chain.rpcUrls[0];
        this.logger.log(
          `Using alternative RPC for chain ${chainId}: ${rpcUrl}`,
        );
      }
    } else if (chain.rpcUrls && chain.rpcUrls.length > 0) {
      rpcUrl = chain.rpcUrls[0];
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl, {
      name: chain.name,
      chainId: parseInt(chainId, 10),
    }, {
      staticNetwork: true, // Prevent automatic network detection spam
    });
    this.providers.set(chainId, provider);
    return provider;
  }

  private getMasterMinterPrivateKey(): string {
    const masterMinterPrivateKey = this.configService.get<string>(
      `MASTER_MINTER_PRIVATE_KEY`,
    );
    if (masterMinterPrivateKey) {
      return masterMinterPrivateKey;
    }

    const defaultKey = this.configService.get<string>(
      'DEPLOYER_PRIVATE_KEY_ONE',
    );
    if (!defaultKey) {
      throw new BadRequestException(
        `Master minter private key not configured. ` +
          `Set MASTER_MINTER_PRIVATE_KEY or DEPLOYER_PRIVATE_KEY_ONE in environment variables.`,
      );
    }

    return defaultKey;
  }

  private getContractInstance(
    chainId: string,
    contractAddress: string,
  ): ethers.Contract {
    const provider = this.getProvider(chainId);
    const masterMinterWallet = new ethers.Wallet(
      this.getMasterMinterPrivateKey(),
      provider,
    );

    return new ethers.Contract(contractAddress, TOKEN_ABI, masterMinterWallet);
  }

  private async getWalletStatus(
    chainId: string,
    contractAddress: string,
    walletAddress: string,
  ): Promise<WalletStatus> {
    const contract = this.getContractInstance(chainId, contractAddress);

    const [isMinter, allowanceBigInt] = await Promise.all([
      contract.isMinter(walletAddress) as Promise<boolean>,
      contract.minterAllowance(walletAddress) as Promise<bigint>,
    ]);

    const tokenConfig = this.tokenConfigService.getSGHSConfig(chainId);
    const allowance = ethers.formatUnits(allowanceBigInt, tokenConfig.decimals);
    const canMint = isMinter && allowanceBigInt > 0n;
    const canBurn = isMinter;

    return {
      address: walletAddress.toLowerCase(),
      isMinter,
      allowance,
      canMint,
      canBurn,
    };
  }

  async getChainWalletStatus(chainId: string): Promise<ChainWalletStatus> {
    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${chainId} not found`);
    }

    const contractAddress =
      this.tokenConfigService.getSGHSConfig(chainId).contractAddress;

    if (!contractAddress) {
      return {
        chainId,
        chainName: chain.name,
        isTestnet: chain.isTestnet,
        contractAddress: null,
        masterMinter: null,
        burnWallet: null,
      };
    }

    let masterMinter: string | null = null;
    try {
      const contract = this.getContractInstance(chainId, contractAddress);
      masterMinter = (await contract.masterMinter()) as string;
    } catch (error) {
      this.logger.warn(
        `Failed to get master minter for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let burnWallet: { address: string } | null = null;
    try {
      burnWallet = await this.prisma.burnWallet.findFirst({
        where: {
          chainId,
          isActive: true,
        },
        select: {
          address: true,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to query burn wallet for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let burnWalletStatus: WalletStatus | null = null;

    if (burnWallet?.address) {
      try {
        burnWalletStatus = await this.getWalletStatus(
          chainId,
          contractAddress,
          burnWallet.address,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to get burn wallet status for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return {
      chainId,
      chainName: chain.name,
      isTestnet: chain.isTestnet,
      contractAddress,
      masterMinter: masterMinter?.toLowerCase() || null,
      burnWallet: burnWalletStatus,
    };
  }

  async getAllChainsWalletStatus(): Promise<ChainWalletStatus[]> {
    const activeChains = this.chainConfigService.getActiveChains();
    const results: ChainWalletStatus[] = [];

    for (const chain of activeChains) {
      try {
        const status = await this.getChainWalletStatus(chain.chainId);
        results.push(status);
      } catch (error) {
        this.logger.error(
          `Failed to get wallet status for chain ${chain.chainId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return results;
  }

  async verifyWallets(dto: VerifyWalletsDto): Promise<{
    chainId: string;
    contractAddress: string;
    masterMinter: string;
    burnWallet: WalletStatus;
  }> {
    try {
      const chain = this.chainConfigService.getChain(dto.chainId);
      if (!chain) {
        throw new NotFoundException(`Chain ${dto.chainId} not found`);
      }

      const contractAddress = this.tokenConfigService.getSGHSConfig(
        dto.chainId,
      ).contractAddress;

      if (!contractAddress) {
        throw new NotFoundException(
          `sGHS contract not deployed on chain ${dto.chainId}`,
        );
      }

      const contract = this.getContractInstance(dto.chainId, contractAddress);
      const masterMinter = (await contract.masterMinter()) as string;

      const burnWallet = await this.getWalletStatus(
        dto.chainId,
        contractAddress,
        dto.burnWalletAddress,
      );

      this.logger.log(
        `Verified burn wallet for chain ${dto.chainId}: ${dto.burnWalletAddress} - isMinter: ${burnWallet.isMinter}, allowance: ${burnWallet.allowance} sGHS`,
      );

      return {
        chainId: dto.chainId,
        contractAddress,
        masterMinter: masterMinter.toLowerCase(),
        burnWallet,
      };
    } catch (error) {
      this.logger.error(
        `Failed to verify burn wallet for chain ${dto.chainId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadRequestException(
        `Failed to verify burn wallet: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  async setupWallets(
    dto: SetupWalletsDto,
    staffId: string,
    request: Request,
  ): Promise<SetupWalletsResult> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    const startTime = Date.now();

    this.logger.log(
      `[SETUP_WALLETS] Starting burn wallet setup for chain ${dto.chainId} by staff ${staffId}`,
    );

    try {
      // 1. Validate chain
      const chain = this.chainConfigService.getChain(dto.chainId);
      if (!chain) {
        throw new NotFoundException(`Chain ${dto.chainId} not found`);
      }

      // 2. Validate wallet address
      if (!ethers.isAddress(dto.burnWalletAddress)) {
        throw new BadRequestException(
          `Invalid burn wallet address: ${String(dto.burnWalletAddress)}`,
        );
      }

      // 3. Validate private key if provided (for validation only)
      if (dto.privateKey) {
        const privateKey = String(dto.privateKey).startsWith('0x')
          ? String(dto.privateKey)
          : `0x${String(dto.privateKey)}`;

        let wallet: ethers.Wallet;
        try {
          wallet = new ethers.Wallet(privateKey);
        } catch (error: unknown) {
          throw new BadRequestException(
            `Invalid private key format: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }

        if (
          wallet.address.toLowerCase() !== dto.burnWalletAddress.toLowerCase()
        ) {
          throw new BadRequestException(
            'Private key does not match the burn wallet address',
          );
        }
      }

      // 4. Check if contract is deployed
      const contractAddress = this.tokenConfigService.getSGHSConfig(
        dto.chainId,
      ).contractAddress;

      if (!contractAddress) {
        throw new NotFoundException(
          `sGHS contract not deployed on chain ${dto.chainId}`,
        );
      }

      // 5. Check if burn wallet already exists for this chain
      const existingWallet = await this.prisma.burnWallet.findFirst({
        where: {
          chainId: dto.chainId,
          isActive: true,
        },
      });

      if (existingWallet) {
        // If same address, update it; otherwise, remove minter role and deactivate old one
        if (
          existingWallet.address.toLowerCase() ===
          dto.burnWalletAddress.toLowerCase()
        ) {
          this.logger.log(
            `Burn wallet ${dto.burnWalletAddress} already exists for chain ${dto.chainId}, updating configuration`,
          );
        } else {
          // Remove minter role from old wallet on-chain before deactivating
          this.logger.log(
            `Removing minter role from old burn wallet ${existingWallet.address} on chain ${dto.chainId}...`,
          );

          try {
            const contract = this.getContractInstance(
              dto.chainId,
              contractAddress,
            );

            // Verify the old wallet is actually a minter before attempting removal
            const isCurrentlyMinter = (await contract.isMinter(
              existingWallet.address,
            )) as boolean;

            if (isCurrentlyMinter) {
              const removeTx = (await contract.removeMinter(
                existingWallet.address,
              )) as ethers.TransactionResponse;

              this.logger.log(
                `Minter removal transaction sent for ${existingWallet.address}: ${removeTx.hash}`,
              );

              const removeReceipt =
                (await removeTx.wait()) as ethers.TransactionReceipt;

              if (!removeReceipt || removeReceipt.status !== 1) {
                throw new BadRequestException(
                  `Failed to remove minter role from old burn wallet ${existingWallet.address}`,
                );
              }

              this.logger.log(
                `✅ Minter role removed from old burn wallet ${existingWallet.address}. Block: ${removeReceipt.blockNumber}, Gas: ${removeReceipt.gasUsed.toString()}`,
              );

              // Verify removal was successful
              const isStillMinter = (await contract.isMinter(
                existingWallet.address,
              )) as boolean;

              if (isStillMinter) {
                throw new BadRequestException(
                  `Failed to verify minter role removal for ${existingWallet.address}`,
                );
              }

              // Audit log for minter removal
              await this.auditLogsService.createAuditLog({
                staffId,
                action: AuditAction.BURN_WALLET_DEACTIVATED,
                description: `Removed minter role from old burn wallet ${existingWallet.address} on ${chain.name}`,
                resource: AuditResource.PLATFORM_WALLET,
                resourceId: existingWallet.id,
                status: AuditStatus.SUCCESS,
                ipAddress,
                userAgent,
                severity: AuditSeverity.HIGH,
                metadata: {
                  chainId: dto.chainId,
                  chainName: chain.name,
                  oldAddress: existingWallet.address,
                  newAddress: dto.burnWalletAddress,
                  action: 'MINTER_ROLE_REMOVED',
                  transactionHash: String(removeTx.hash),
                  blockNumber: Number(removeReceipt.blockNumber),
                } as AuditLogMetadata,
              });
            } else {
              this.logger.log(
                `Old burn wallet ${existingWallet.address} is not a minter, skipping on-chain removal`,
              );
            }
          } catch (error) {
            this.logger.error(
              `Failed to remove minter role from old burn wallet ${existingWallet.address}: ${error instanceof Error ? error.message : String(error)}`,
            );

            // Audit log for failure
            await this.auditLogsService.createAuditLog({
              staffId,
              action: AuditAction.BURN_WALLET_DEACTIVATED,
              description: `Failed to remove minter role from old burn wallet ${existingWallet.address}: ${error instanceof Error ? error.message : 'Unknown error'}`,
              resource: AuditResource.PLATFORM_WALLET,
              resourceId: existingWallet.id,
              status: AuditStatus.FAILED,
              ipAddress,
              userAgent,
              severity: AuditSeverity.HIGH,
              metadata: {
                chainId: dto.chainId,
                chainName: chain.name,
                oldAddress: existingWallet.address,
                error: error instanceof Error ? error.message : 'Unknown error',
              } as AuditLogMetadata,
            });

            // Re-throw to prevent wallet replacement if minter removal fails
            throw new BadRequestException(
              `Cannot configure new burn wallet: Failed to remove minter role from existing wallet ${existingWallet.address}. ` +
                `Error: ${error instanceof Error ? error.message : 'Unknown error'}. ` +
                `This is a security requirement to prevent multiple active minter wallets.`,
            );
          }

          // Deactivate old wallet in database after successful on-chain removal
          await this.prisma.burnWallet.update({
            where: { id: existingWallet.id },
            data: { isActive: false },
          });

          this.logger.log(
            `Deactivated old burn wallet ${existingWallet.address} in database for chain ${dto.chainId}`,
          );
        }
      }

      // 6. Check if this address is already registered on another chain
      const duplicateAddress = await this.prisma.burnWallet.findFirst({
        where: {
          address: dto.burnWalletAddress.toLowerCase(),
          chainId: { not: dto.chainId },
        },
      });

      if (duplicateAddress) {
        throw new BadRequestException(
          `This wallet address is already registered as a burn wallet on chain ${duplicateAddress.chainId}`,
        );
      }

      // 7. Verify private key is in environment variable
      const envKeyName = `BURN_WALLET_PRIVATE_KEY_${dto.chainId}`;
      const envPrivateKey = process.env[envKeyName];

      if (!envPrivateKey) {
        throw new BadRequestException(
          `Private key not found in environment variable: ${envKeyName}. ` +
            `Please add it to your .env file before configuring the burn wallet. ` +
            `Format: ${envKeyName}=0x...`,
        );
      }

      // Verify the private key in env matches the provided address
      let envWallet: ethers.Wallet;
      try {
        envWallet = new ethers.Wallet(envPrivateKey);
      } catch (error: unknown) {
        throw new BadRequestException(
          `Invalid private key format in environment variable ${envKeyName}. ` +
            `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      if (
        envWallet.address.toLowerCase() !== dto.burnWalletAddress.toLowerCase()
      ) {
        throw new BadRequestException(
          `Private key in environment variable ${envKeyName} does not match the provided address. ` +
            `Expected address: ${envWallet.address}, but got: ${dto.burnWalletAddress}. ` +
            `Please verify the private key in your .env file matches the wallet address.`,
        );
      }

      // 8. Get contract instance and verify master minter
      const contract = this.getContractInstance(dto.chainId, contractAddress);
      const provider = this.getProvider(dto.chainId);
      const masterMinterPrivateKey = this.getMasterMinterPrivateKey();
      const masterMinterWallet = new ethers.Wallet(
        masterMinterPrivateKey,
        provider,
      );

      const currentMasterMinter = (await contract.masterMinter()) as string;
      if (
        currentMasterMinter.toLowerCase() !==
        masterMinterWallet.address.toLowerCase()
      ) {
        throw new BadRequestException(
          `Current account (${masterMinterWallet.address}) is not the master minter. ` +
            `Master minter is ${currentMasterMinter}. ` +
            `Please use the correct master minter private key.`,
        );
      }

      // 9. Configure burn wallet as minter on-chain (with 0 allowance for burn-only)
      this.logger.log(
        `Configuring burn wallet ${dto.burnWalletAddress} as minter on chain ${dto.chainId}...`,
      );

      const burnAllowanceBigInt = 0n; // Burn-only wallet
      const burnTx = (await contract.configureMinter(
        dto.burnWalletAddress,
        burnAllowanceBigInt,
      )) as ethers.TransactionResponse;

      this.logger.log(
        `Burn wallet minter configuration transaction sent: ${burnTx.hash}`,
      );

      const burnReceipt = (await burnTx.wait()) as ethers.TransactionReceipt;
      if (!burnReceipt || burnReceipt.status !== 1) {
        throw new BadRequestException(
          'Failed to configure burn wallet as minter on-chain',
        );
      }

      this.logger.log(
        `Burn wallet configured as minter on-chain. Block: ${burnReceipt.blockNumber}, Gas: ${burnReceipt.gasUsed.toString()}`,
      );

      // 10. Verify on-chain configuration with retry logic
      let burnWalletStatus: WalletStatus | undefined = undefined;
      let verificationAttempts = 0;
      const maxVerificationAttempts = 5;
      const verificationDelay = 2000; // 2 seconds between attempts

      while (verificationAttempts < maxVerificationAttempts) {
        verificationAttempts++;

        // Add delay before checking (except first attempt)
        if (verificationAttempts > 1) {
          this.logger.log(
            `Waiting ${verificationDelay}ms before verification attempt ${verificationAttempts}...`,
          );
          await new Promise((resolve) =>
            setTimeout(resolve, verificationDelay),
          );
        }

        burnWalletStatus = await this.getWalletStatus(
          dto.chainId,
          contractAddress,
          dto.burnWalletAddress,
        );

        this.logger.log(
          `Verification attempt ${verificationAttempts}: isMinter=${burnWalletStatus.isMinter}`,
        );

        if (burnWalletStatus.isMinter) {
          this.logger.log('Burn wallet minter status verified successfully');
          break;
        }

        if (verificationAttempts === maxVerificationAttempts) {
          // Assign a fallback value to burnWalletStatus to avoid using it unassigned
          burnWalletStatus = await this.getWalletStatus(
            dto.chainId,
            contractAddress,
            dto.burnWalletAddress,
          );
          throw new BadRequestException(
            `Failed to verify burn wallet as minter after ${maxVerificationAttempts} attempts. ` +
              `The transaction was confirmed (${burnTx.hash}) but the RPC provider may have stale state. ` +
              `Please wait a few moments and check the wallet status manually.`,
          );
        }
      }

      // 11. Create or update burn wallet record in database
      const burnWallet =
        existingWallet &&
        existingWallet.address.toLowerCase() ===
          dto.burnWalletAddress.toLowerCase()
          ? await this.prisma.burnWallet.update({
              where: { id: existingWallet.id },
              data: {
                chainName: chain.name,
                address: dto.burnWalletAddress.toLowerCase(),
                isActive: true,
                purpose: `Burn wallet for ${chain.name} - receives sGHS for redemptions`,
              },
            })
          : await this.prisma.burnWallet.create({
              data: {
                chainId: dto.chainId,
                chainName: chain.name,
                address: dto.burnWalletAddress.toLowerCase(),
                isActive: true,
                purpose: `Burn wallet for ${chain.name} - receives sGHS for redemptions`,
                totalReceived: 0,
                totalBurned: 0,
              },
            });

      // 12. Audit log
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.BURN_WALLET_ADDED,
        description: `Configured burn wallet for ${chain.name}: ${dto.burnWalletAddress} (on-chain + database)`,
        resource: AuditResource.PLATFORM_WALLET,
        resourceId: burnWallet.id,
        status: AuditStatus.SUCCESS,
        ipAddress,
        userAgent,
        severity: AuditSeverity.HIGH,
        metadata: {
          chainId: dto.chainId,
          chainName: chain.name,
          address: dto.burnWalletAddress,
          type: 'BURN',
          transactionHash: String(burnTx.hash),
          blockNumber: Number(burnReceipt.blockNumber),
          isMinter: burnWalletStatus?.isMinter ?? false,
          allowance: burnWalletStatus?.allowance ?? '0',
        } as AuditLogMetadata,
      });

      const duration = Date.now() - startTime;
      this.logger.log(
        `✅ Burn wallet setup completed for ${chain.name} in ${duration}ms: ${burnWallet.address} by staff ${staffId}`,
      );

      // 13. Emit event to trigger wallet initialization in TokenBurnService
      this.eventEmitter.emit('burn-wallet.configured', {
        chainId: dto.chainId,
        walletId: burnWallet.id,
      });

      return {
        success: true,
        message: `Burn wallet configured successfully for ${chain.name}`,
        chainId: dto.chainId,
        burnWallet: {
          id: burnWallet.id,
          address: burnWallet.address,
          isMinter: burnWalletStatus?.isMinter ?? false,
          allowance: burnWalletStatus?.allowance ?? '0',
          isActive: burnWallet.isActive,
        },
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `Failed to setup burn wallet for chain ${dto.chainId} after ${duration}ms: ${error instanceof Error ? error.message : String(error)}`,
      );

      // Audit log for failure
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.BURN_WALLET_ADDED,
        description: `Failed to configure burn wallet: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resource: AuditResource.PLATFORM_WALLET,
        resourceId: '',
        status: AuditStatus.FAILED,
        ipAddress,
        userAgent,
        severity: AuditSeverity.HIGH,
        metadata: {
          chainId: dto.chainId,
          address: dto.burnWalletAddress,
          error: error instanceof Error ? error.message : 'Unknown error',
        } as AuditLogMetadata,
      });

      throw error;
    }
  }
}
