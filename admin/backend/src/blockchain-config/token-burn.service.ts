import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';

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

/**
 * Burn wallet is configured via environment only (no database).
 * Set MAIN_ERC20_BURN_ADDRESS_PK (one key for all chains) or BURN_WALLET_PRIVATE_KEY_{chainId}.
 * Redemptions use HD wallets and sweep to the main burn address; admin burns from that address.
 */
@Injectable()
export class TokenBurnService implements OnModuleInit {
  private readonly logger = new Logger(TokenBurnService.name);
  private providers: Map<string, ethers.Provider> = new Map();
  private sghsContracts: Map<string, ethers.Contract> = new Map();
  private burnWallets: Map<string, ethers.Wallet> = new Map();

  constructor(
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.initializeBurnWalletsFromEnv();

    setTimeout(() => {
      void (async () => {
        try {
          const chains = await this.chainConfigService.getActiveChains();
          for (const chain of chains) {
            if (this.burnWallets.has(chain.chainId)) continue;
            const pk = this.getPrivateKeyFromEnv(chain.chainId, chain.name);
            if (pk) {
              this.logger.log(
                `Retrying burn wallet init for ${chain.name} (${chain.chainId})`,
              );
              await this.initializeSingleBurnWallet(chain.chainId);
            }
          }
        } catch (error) {
          this.logger.error('Retry burn wallet initialization failed:', error);
        }
      })();
    }, 5000);
  }

  /**
   * Initialize burn wallets from environment only.
   * For each active chain, if BURN_WALLET_PRIVATE_KEY_{chainId} is set, create wallet and contract.
   */
  private async initializeBurnWalletsFromEnv() {
    try {
      const chains = await this.chainConfigService.getActiveChains();
      let initialized = 0;
      for (const chain of chains) {
        const pk = this.getPrivateKeyFromEnv(chain.chainId, chain.name);
        if (!pk) continue;
        try {
          await this.initializeSingleBurnWallet(chain.chainId);
          initialized++;
        } catch (error) {
          this.logger.error(
            `Failed to initialize burn wallet for ${chain.name} (${chain.chainId}):`,
            error,
          );
        }
      }
      if (initialized > 0) {
        this.logger.log(
          `Initialized ${initialized} burn wallet(s) from environment`,
        );
      } else {
        this.logger.warn(
          'No burn wallets initialized. Set MAIN_ERC20_BURN_ADDRESS_PK (one key for all chains) or BURN_WALLET_PRIVATE_KEY_{chainId}.',
        );
      }
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error.code === 'P2021' ||
          (typeof error === 'object' &&
            'message' in error &&
            typeof (error as { message: string }).message === 'string' &&
            (error as { message: string }).message.includes('does not exist')))
      ) {
        this.logger.warn(
          'Chain config not ready. Burn wallets will retry after delay.',
        );
        return;
      }
      throw error;
    }
  }

  /**
   * Initialize a single burn wallet for a chain from env (no DB).
   */
  async initializeSingleBurnWallet(chainId: string) {
    const chain = await this.chainConfigService.getChain(chainId);

    if (!chain) {
      this.logger.warn(`Chain ${chainId} not found`);
      return;
    }

    const privateKey = this.getPrivateKeyFromEnv(chainId, chain.name);
    if (!privateKey) {
      this.logger.warn(
        `No MAIN_ERC20_BURN_ADDRESS_PK or BURN_WALLET_PRIVATE_KEY_${chainId} for chain ${chainId}. Skip.`,
      );
      return;
    }

    const provider = new ethers.JsonRpcProvider(
      chain.rpcUrl,
      {
        name: chain.name,
        chainId: parseInt(chainId, 10),
      },
      { staticNetwork: true },
    );
    this.providers.set(chainId, provider);

    let wallet: ethers.Wallet;
    try {
      wallet = new ethers.Wallet(privateKey, provider);
    } catch (error) {
      this.logger.error(
        `Invalid private key for chain ${chainId}: ${error instanceof Error ? error.message : error}`,
      );
      throw error;
    }

    const expectedAddress = (
      process.env.MAIN_ERC20_BURN_ADDRESS ??
      process.env.REDEMPTION_VAULT_ADDRESS ??
      ''
    ).trim();
    if (
      expectedAddress &&
      wallet.address.toLowerCase() !== expectedAddress.toLowerCase()
    ) {
      this.logger.warn(
        `Burn wallet address for ${chainId} (${wallet.address}) does not match MAIN_ERC20_BURN_ADDRESS (${expectedAddress}).`,
      );
    }

    this.burnWallets.set(chainId, wallet);

    const sghsConfig = this.tokenConfigService.getSGHSConfig(chainId);
    if (!sghsConfig?.contractAddress) {
      this.logger.warn(
        `No sGHS contract for chain ${chainId}. Burn wallet loaded but burns will fail until contract is set.`,
      );
      return;
    }

    const tokenAbi = [
      'function transfer(address to, uint256 amount) returns (bool)',
      'function balanceOf(address account) view returns (uint256)',
      'function burn(uint256 amount) returns (bool)',
      'function isMinter(address account) view returns (bool)',
      'function isBlacklisted(address account) view returns (bool)',
      'event Transfer(address indexed from, address indexed to, uint256 value)',
    ];

    try {
      // Read-only check: use provider only (no signer). The proxy reverts if the caller is the
      // proxy admin ("Cannot call fallback function from the proxy admin"), and the burn wallet
      // is often the proxy admin, so we must not use the wallet as caller for view calls.
      const readOnlyContract = new ethers.Contract(
        sghsConfig.contractAddress,
        tokenAbi,
        provider,
      );
      const isMinter = (await readOnlyContract.isMinter(
        wallet.address,
      )) as boolean;
      if (!isMinter) {
        this.logger.warn(
          `Burn wallet ${wallet.address} is NOT a minter on chain ${chainId}. Configure via master minter.`,
        );
      } else {
        this.logger.log(
          `Burn wallet initialized: ${chain.name} (${chainId}) - ${wallet.address}`,
        );
      }

      // Contract connected to wallet for state-changing calls (burn) and balance reads
      const contract = new ethers.Contract(
        sghsConfig.contractAddress,
        tokenAbi,
        wallet,
      );
      this.sghsContracts.set(chainId, contract);
    } catch (error) {
      this.logger.error(
        `Failed to create contract for chain ${chainId}: ${error instanceof Error ? error.message : error}`,
      );
      this.burnWallets.delete(chainId);
      throw error;
    }
  }

  getBurnWalletAddress(chainId: string): string | null {
    return this.burnWallets.get(chainId)?.address ?? null;
  }

  /**
   * Get all burn wallets currently loaded from env (chainId, chainName, address).
   */
  async getBurnWalletAddresses() {
    const result: Array<{
      chainId: string;
      chainName: string;
      address: string;
      isActive: boolean;
      qrCode: string;
      instructions: string[];
    }> = [];
    for (const [chainId, wallet] of this.burnWallets) {
      const chain = await this.chainConfigService.getChain(chainId);
      result.push({
        chainId,
        chainName: chain?.name ?? chainId,
        address: wallet.address,
        isActive: true,
        qrCode: `ethereum:${wallet.address}`,
        instructions: [
          `Send sGHS to this address on ${chain?.name ?? chainId}`,
          'Only send sGHS tokens - no other tokens',
          'Send from your verified wallet',
          'We will process your redemption within 1-3 business days',
        ],
      });
    }
    result.sort((a, b) => a.chainName.localeCompare(b.chainName));
    return result;
  }

  async getBurnWalletBalance(chainId: string): Promise<{
    chainId: string;
    address: string;
    balance: number;
    balanceRaw: string;
  }> {
    const contract = this.sghsContracts.get(chainId);
    const wallet = this.burnWallets.get(chainId);
    const provider = this.providers.get(chainId);

    if (!contract || !wallet || !provider) {
      throw new NotFoundException(
        `Burn wallet not initialized for chain ${chainId}. Set MAIN_ERC20_BURN_ADDRESS_PK (or BURN_WALLET_PRIVATE_KEY_${chainId}) in .env and restart.`,
      );
    }

    // View call via provider only (proxy reverts if caller is proxy admin)
    const readOnly = new ethers.Contract(
      contract.target as string,
      ['function balanceOf(address account) view returns (uint256)'],
      provider,
    );
    const balance: bigint = (await readOnly.balanceOf(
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

  async burnTokens(chainId: string, amount: number): Promise<BurnResult> {
    const contract = this.sghsContracts.get(chainId);
    const burnWallet = this.burnWallets.get(chainId);

    if (!contract || !burnWallet) {
      throw new NotFoundException(
        `No burn wallet configured for chain ${chainId}. ` +
          `Set MAIN_ERC20_BURN_ADDRESS_PK or BURN_WALLET_PRIVATE_KEY_${chainId} in .env and restart the server.`,
      );
    }

    const amountInSmallestUnit = ethers.parseUnits(
      amount.toString(),
      2, // 2 decimals for pesewas
    );

    this.logger.log(`Burning ${amount} sGHS on chain ${chainId}...`);

    const provider = this.providers.get(chainId);
    if (!provider) {
      throw new BadRequestException(
        `Provider not initialized for chain ${chainId}`,
      );
    }

    try {
      // View calls via provider only: proxy reverts if caller is the proxy admin (our burn wallet)
      const readOnly = new ethers.Contract(
        contract.target as string,
        [
          'function isMinter(address account) view returns (bool)',
          'function isBlacklisted(address account) view returns (bool)',
        ],
        provider,
      );
      const isMinter = (await readOnly.isMinter(burnWallet.address)) as boolean;
      if (!isMinter) {
        throw new BadRequestException(
          `Burn wallet ${burnWallet.address} is not configured as a minter on chain ${chainId}. ` +
            `Use master minter: configureMinter(${burnWallet.address}, 0).`,
        );
      }

      const isBlacklisted = (await readOnly.isBlacklisted(
        burnWallet.address,
      )) as boolean;
      if (isBlacklisted) {
        throw new BadRequestException(
          `Burn wallet ${burnWallet.address} is blacklisted on chain ${chainId}.`,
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
        gasOptions = {
          maxFeePerGas: (feeData.maxFeePerGas * 120n) / 100n,
          maxPriorityFeePerGas: feeData.maxPriorityFeePerGas,
        };
      } else if (feeData.gasPrice) {
        gasOptions = {
          gasPrice: (feeData.gasPrice * 120n) / 100n,
        };
      } else {
        throw new BadRequestException('Unable to determine gas fees');
      }

      const burnTx = (await contract.burn(
        amountInSmallestUnit,
        gasOptions,
      )) as ethers.TransactionResponse;

      this.logger.log(`Burn transaction sent: ${burnTx.hash}`);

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

  getBurnWallet(chainId: string): ethers.Wallet | undefined {
    return this.burnWallets.get(chainId);
  }

  getSGHSContract(chainId: string): ethers.Contract | undefined {
    return this.sghsContracts.get(chainId);
  }

  removeBurnWallet(chainId: string): void {
    this.burnWallets.delete(chainId);
    this.sghsContracts.delete(chainId);
    this.providers.delete(chainId);
    this.logger.log(`Removed burn wallet for chain ${chainId}`);
  }

  /**
   * Resolve burn wallet private key. One key for all chains: MAIN_ERC20_BURN_ADDRESS_PK.
   * Optional per-chain override: BURN_WALLET_PRIVATE_KEY_{chainId}.
   */
  private getPrivateKeyFromEnv(
    chainId: string,
    chainName: string,
  ): string | null {
    const mainKey = this.configService.get<string>(
      'MAIN_ERC20_BURN_ADDRESS_PK',
    );
    if (mainKey?.trim()) return mainKey.trim();

    const keyByChainId = this.configService.get<string>(
      `BURN_WALLET_PRIVATE_KEY_${chainId}`,
    );
    if (keyByChainId) return keyByChainId;

    const chainNameKey = chainName
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '');
    const keyByChainName = this.configService.get<string>(
      `BURN_WALLET_PRIVATE_KEY_${chainNameKey}`,
    );
    return keyByChainName ?? null;
  }
}
