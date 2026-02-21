import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers, HDNodeWallet, Mnemonic } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';

export interface DerivedAddress {
  address: string;
  derivationPath: string;
  index: number;
}

@Injectable()
export class HdWalletService implements OnModuleInit {
  private readonly logger = new Logger(HdWalletService.name);
  private mnemonic: Mnemonic | null = null;
  private mainVaultAddress: string | null = null;

  // Derivation path base: m/44'/60'/0'/0
  // Full path: m/44'/60'/0'/0/{index}
  // Vault address is separate (not derived from this HD wallet)
  // So redemption addresses start at index 0
  private readonly DERIVATION_PATH_BASE = "m/44'/60'/0'/0";
  private readonly REDEMPTION_START_INDEX = 0;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
  ) {}

  onModuleInit() {
    this.initializeWallet();
  }

  /**
   * Initialize HD wallet from environment
   */
  private initializeWallet() {
    const mnemonicPhrase = this.configService.get<string>('HD_WALLET_MNEMONIC');
    const vaultAddress = this.configService.get<string>('MAIN_VAULT_ADDRESS');

    if (!mnemonicPhrase) {
      this.logger.warn(
        'HD_WALLET_MNEMONIC not set. Unique redemption addresses will not be available.',
      );
      return;
    }

    if (!vaultAddress) {
      this.logger.warn(
        'MAIN_VAULT_ADDRESS not set. Sweeper will not be able to move funds.',
      );
    }

    this.mainVaultAddress = vaultAddress || null;

    try {
      // Create mnemonic object (not wallet) to derive addresses later
      this.mnemonic = Mnemonic.fromPhrase(mnemonicPhrase);
      this.logger.log('HD Wallet initialized successfully');
      this.logger.log(
        `First address (index 0): ${ethers.HDNodeWallet.fromMnemonic(this.mnemonic, this.DERIVATION_PATH_BASE + '/0').address}`,
      );
    } catch (error) {
      this.logger.error('Failed to initialize HD wallet:', error);
    }
  }

  /**
   * Check if HD wallet is available
   */
  isAvailable(): boolean {
    return this.mnemonic !== null;
  }

  /**
   * Get next available derivation index for a chain
   * Vault address is separate, so redemption addresses start at 0
   */
  private async getNextDerivationIndex(chainId: string): Promise<number> {
    const lastAddress = await this.prisma.redemptionAddress.findFirst({
      where: { chainId },
      orderBy: { createdAt: 'desc' },
      select: { derivationPath: true },
    });

    if (!lastAddress) {
      return this.REDEMPTION_START_INDEX; // Start at 0
    }

    // Extract index from path: m/44'/60'/0'/0/{index}
    const parts = lastAddress.derivationPath.split('/');
    const lastIndex = parseInt(parts[parts.length - 1], 10);
    return lastIndex + 1;
  }

  /**
   * Derive a new unique address for redemption
   */
  async deriveNewAddress(
    chainId: string,
    redemptionId: string,
  ): Promise<DerivedAddress | null> {
    if (!this.mnemonic) {
      this.logger.error('HD wallet not initialized');
      return null;
    }

    const index = await this.getNextDerivationIndex(chainId);
    const derivationPath = `${this.DERIVATION_PATH_BASE}/${index}`;

    try {
      // Derive wallet from mnemonic with full path
      const derivedWallet = HDNodeWallet.fromMnemonic(
        this.mnemonic,
        derivationPath,
      );

      this.logger.log(
        `Derived new address for redemption ${redemptionId}: ${derivedWallet.address}`,
      );

      return {
        address: derivedWallet.address,
        derivationPath,
        index,
      };
    } catch (error) {
      this.logger.error(`Failed to derive address: ${error}`);
      return null;
    }
  }

  /**
   * Get wallet for a specific derivation path (used for signing)
   */
  getWalletForPath(derivationPath: string): HDNodeWallet | null {
    if (!this.mnemonic) {
      return null;
    }

    try {
      return HDNodeWallet.fromMnemonic(this.mnemonic, derivationPath);
    } catch (error) {
      this.logger.error(
        `Failed to get wallet for path ${derivationPath}: ${error}`,
      );
      return null;
    }
  }

  /**
   * Check balance of a derived address
   */
  async checkAddressBalance(
    chainId: string,
    address: string,
  ): Promise<{
    tokenBalance: bigint;
    nativeBalance: bigint;
  } | null> {
    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      this.logger.error(`Chain ${chainId} not found`);
      return null;
    }

    const rpcUrl = chain.rpcUrls?.[0] || chain.rpcUrl;
    if (!rpcUrl) {
      this.logger.error(`No RPC URL for chain ${chainId}`);
      return null;
    }

    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const tokenConfig = this.tokenConfigService.getSGHSConfig(chainId);

      // Get native balance
      const nativeBalance = await provider.getBalance(address);

      // Get token balance
      const tokenContract = new ethers.Contract(
        tokenConfig.contractAddress || ethers.ZeroAddress,
        ['function balanceOf(address) view returns (uint256)'],
        provider,
      );
      const tokenBalance = (await tokenContract.balanceOf(address)) as bigint;

      return { tokenBalance, nativeBalance };
    } catch (error) {
      this.logger.error(`Failed to check balance for ${address}: ${error}`);
      return null;
    }
  }

  /**
   * Sweep tokens from a derived address to main vault
   */
  async sweepTokens(
    chainId: string,
    fromAddress: string,
    derivationPath: string,
    amount: bigint,
  ): Promise<{ txHash: string } | null> {
    if (!this.mnemonic) {
      this.logger.error('HD wallet not initialized');
      return null;
    }

    if (!this.mainVaultAddress) {
      this.logger.error('Main vault address not configured');
      return null;
    }

    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      this.logger.error(`Chain ${chainId} not found`);
      return null;
    }

    const rpcUrl = chain.rpcUrls?.[0] || chain.rpcUrl;
    if (!rpcUrl) {
      this.logger.error(`No RPC URL for chain ${chainId}`);
      return null;
    }

    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const derivedWallet = HDNodeWallet.fromMnemonic(
        this.mnemonic,
        derivationPath,
      );
      const wallet = derivedWallet.connect(provider);
      const tokenConfig = this.tokenConfigService.getSGHSConfig(chainId);

      // Transfer tokens to main vault
      const tokenContract = new ethers.Contract(
        tokenConfig.contractAddress || ethers.ZeroAddress,
        ['function transfer(address,uint256) returns (bool)'],
        wallet,
      );

      const tx = (await tokenContract.transfer(
        this.mainVaultAddress,
        amount,
      )) as ethers.TransactionResponse;
      this.logger.log(`Sweep transaction submitted: ${tx.hash}`);

      // Wait for confirmation
      const receipt = await tx.wait();
      this.logger.log(
        `Sweep transaction confirmed: ${receipt?.hash ?? tx.hash}`,
      );

      return { txHash: tx.hash };
    } catch (error) {
      this.logger.error(`Failed to sweep tokens from ${fromAddress}: ${error}`);
      return null;
    }
  }

  /**
   * Get all pending addresses that need monitoring
   */
  async getPendingAddresses(): Promise<
    {
      id: string;
      redemptionId: string;
      chainId: string;
      address: string;
      derivationPath: string;
      expectedAmount: bigint;
    }[]
  > {
    const addresses = await this.prisma.redemptionAddress.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        redemption: {
          select: {
            cryptoAmount: true,
          },
        },
      },
    });

    return addresses.map((addr) => ({
      id: addr.id,
      redemptionId: addr.redemptionId,
      chainId: addr.chainId,
      address: addr.address,
      derivationPath: addr.derivationPath,
      expectedAmount: BigInt(addr.expectedAmount.toString()),
    }));
  }

  /**
   * Get main vault address
   */
  getMainVaultAddress(): string | null {
    return this.mainVaultAddress;
  }
}
