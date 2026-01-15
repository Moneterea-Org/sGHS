import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
  private readonly alchemyApiKey: string;
  private initialized = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.alchemyApiKey = this.configService.get('ALCHEMY_API_KEY') || '';
  }

  async onModuleInit() {
    await this.initializeChains();
  }

  private getAlchemyRpc(network: string): string | null {
    if (!this.alchemyApiKey) return null;
    return `https://${network}.g.alchemy.com/v2/${this.alchemyApiKey}`;
  }

  private async initializeChains() {
    try {
      const dbChains = await this.prisma.chainConfiguration.findMany();

      if (dbChains.length > 0) {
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
        return;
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
          'Cannot connect to database to load chain configurations. Service will start with empty chain data.',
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
          'ChainConfiguration table does not exist. Please run database migrations: npx prisma migrate deploy',
        );
        return;
      }
      this.logger.warn(
        `Could not load chains from database, using defaults: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async refreshFromDatabase(): Promise<void> {
    this.chains.clear();
    await this.initializeChains();
  }

  getChain(chainId: string): ChainConfig | undefined {
    return this.chains.get(chainId);
  }

  getAllChains(): ChainConfig[] {
    return Array.from(this.chains.values());
  }

  getActiveChains(): ChainConfig[] {
    return Array.from(this.chains.values()).filter((chain) => chain.isActive);
  }

  getMainnets(): ChainConfig[] {
    return Array.from(this.chains.values()).filter(
      (chain) => !chain.isTestnet && chain.isActive,
    );
  }

  getTestnets(): ChainConfig[] {
    return Array.from(this.chains.values()).filter(
      (chain) => chain.isTestnet && chain.isActive,
    );
  }

  isValidChain(chainId: string): boolean {
    return this.chains.has(chainId);
  }

  isActiveChain(chainId: string): boolean {
    const chain = this.chains.get(chainId);
    return chain?.isActive ?? false;
  }

  getChainByShortName(shortName: string): ChainConfig | undefined {
    return Array.from(this.chains.values()).find(
      (chain) => chain.shortName.toLowerCase() === shortName.toLowerCase(),
    );
  }

  getFallbackRpc(chainId: string, failedRpc: string): string | undefined {
    const chain = this.chains.get(chainId);
    if (!chain) return undefined;

    const rpcIndex = chain.rpcUrls.indexOf(failedRpc);
    if (rpcIndex === -1 || rpcIndex === chain.rpcUrls.length - 1) {
      return chain.rpcUrls[0];
    }
    return chain.rpcUrls[rpcIndex + 1];
  }

  getTransactionUrl(chainId: string, txHash: string): string {
    const chain = this.chains.get(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/tx/${txHash}`;
  }

  getAddressUrl(chainId: string, address: string): string {
    const chain = this.chains.get(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/address/${address}`;
  }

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
