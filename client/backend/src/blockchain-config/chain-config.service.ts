import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ChainConfig {
  chainId: string;
  chainIdHex: string;
  name: string;
  shortName: string;
  rpcUrl: string;
  rpcUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  blockExplorer: string;
  blockExplorerApi?: string;
  isTestnet: boolean;
  isActive: boolean;
  gasPrice?: {
    min: string;
    max: string;
  };
}

@Injectable()
export class ChainConfigService implements OnModuleInit {
  private readonly logger = new Logger(ChainConfigService.name);
  private readonly chains: Map<string, ChainConfig> = new Map();
  private initialized = false;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.initializeChains();
  }

  private async initializeChains() {
    try {
      const dbChains = await this.prisma.chainConfiguration.findMany();

      for (const chain of dbChains) {
        this.chains.set(chain.chainId, {
          chainId: chain.chainId,
          chainIdHex: chain.chainIdHex,
          name: chain.name,
          shortName: chain.shortName,
          rpcUrl: chain.rpcUrl,
          rpcUrls: chain.rpcUrls,
          nativeCurrency: {
            name: chain.nativeCurrencyName,
            symbol: chain.nativeCurrencySymbol,
            decimals: chain.nativeCurrencyDecimals,
          },
          blockExplorer: chain.blockExplorer,
          blockExplorerApi: chain.blockExplorerApi || undefined,
          isTestnet: chain.isTestnet,
          isActive: chain.isActive,
          gasPrice:
            chain.gasPriceMin && chain.gasPriceMax
              ? { min: chain.gasPriceMin, max: chain.gasPriceMax }
              : undefined,
        });
      }

      this.logger.log(
        `Loaded ${this.chains.size} blockchain networks from database`,
      );
      this.initialized = true;
    } catch (error) {
      const errorMsg =
        error && typeof error === 'object' && 'message' in error
          ? (error as { message: string }).message
          : String(error);
      this.logger.error(`Failed to load chains from database: ${errorMsg}`);
      this.initialized = false;
    }
  }

  /**
   * Refresh chains from database
   */
  async refreshFromDatabase(): Promise<void> {
    this.chains.clear();
    this.initialized = false;
    await this.initializeChains();
  }

  /**
   * Get chain configuration by ID
   */
  getChain(chainId: string): ChainConfig | undefined {
    return this.chains.get(chainId);
  }

  /**
   * Get all chains
   */
  getAllChains(): ChainConfig[] {
    return Array.from(this.chains.values());
  }

  /**
   * Get only active chains
   */
  getActiveChains(): ChainConfig[] {
    return Array.from(this.chains.values()).filter((chain) => chain.isActive);
  }

  /**
   * Get mainnet chains
   */
  getMainnets(): ChainConfig[] {
    return Array.from(this.chains.values()).filter(
      (chain) => !chain.isTestnet && chain.isActive,
    );
  }

  /**
   * Get testnet chains
   */
  getTestnets(): ChainConfig[] {
    return Array.from(this.chains.values()).filter(
      (chain) => chain.isTestnet && chain.isActive,
    );
  }

  /**
   * Check if chain ID is valid
   */
  isValidChain(chainId: string): boolean {
    return this.chains.has(chainId);
  }

  /**
   * Check if chain is active
   */
  isActiveChain(chainId: string): boolean {
    const chain = this.chains.get(chainId);
    return chain?.isActive ?? false;
  }

  /**
   * Get chain by short name
   */
  getChainByShortName(shortName: string): ChainConfig | undefined {
    return Array.from(this.chains.values()).find(
      (chain) => chain.shortName.toLowerCase() === shortName.toLowerCase(),
    );
  }

  /**
   * Get fallback RPC URL if primary fails
   */
  getFallbackRpc(chainId: string, failedRpc: string): string | undefined {
    const chain = this.chains.get(chainId);
    if (!chain) return undefined;

    const rpcIndex = chain.rpcUrls.indexOf(failedRpc);
    if (rpcIndex === -1 || rpcIndex === chain.rpcUrls.length - 1) {
      return chain.rpcUrls[0];
    }
    return chain.rpcUrls[rpcIndex + 1];
  }

  /**
   * Get block explorer URL for transaction
   */
  getTransactionUrl(chainId: string, txHash: string): string {
    const chain = this.chains.get(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/tx/${txHash}`;
  }

  /**
   * Get block explorer URL for address
   */
  getAddressUrl(chainId: string, address: string): string {
    const chain = this.chains.get(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/address/${address}`;
  }

  /**
   * Toggle chain active status (admin function)
   */
  setChainActive(chainId: string, isActive: boolean): boolean {
    const chain = this.chains.get(chainId);
    if (!chain) return false;

    chain.isActive = isActive;
    this.logger.log(
      `Chain ${chain.name} (${chainId}) set to ${isActive ? 'active' : 'inactive'}`,
    );
    return true;
  }
}
