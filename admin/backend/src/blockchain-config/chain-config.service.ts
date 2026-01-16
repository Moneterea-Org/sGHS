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
  private readonly alchemyApiKey: string;
  private initialized = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.alchemyApiKey = this.configService.get('ALCHEMY_API_KEY') || '';
  }

  async onModuleInit() {
    // await this.initializeChains();
  }

  async getChain(chainId: string): Promise<ChainConfig | undefined> {
    try {
      const dbChain = await this.prisma.chainConfiguration.findUnique({
        where: { chainId },
      });

      if (!dbChain) return undefined;

      return {
        chainId: dbChain.chainId,
        chainIdHex: dbChain.chainIdHex,
        name: dbChain.name,
        shortName: dbChain.shortName,
        rpcUrl: dbChain.rpcUrl,
        rpcUrls: dbChain.rpcUrls,
        nativeCurrency: {
          name: dbChain.nativeCurrencyName,
          symbol: dbChain.nativeCurrencySymbol,
          decimals: dbChain.nativeCurrencyDecimals,
        },
        blockExplorer: dbChain.blockExplorer,
        blockExplorerApi: dbChain.blockExplorerApi || undefined,
        isTestnet: dbChain.isTestnet,
        isActive: dbChain.isActive,
        gasPrice:
          dbChain.gasPriceMin && dbChain.gasPriceMax
            ? { min: dbChain.gasPriceMin, max: dbChain.gasPriceMax }
            : undefined,
      };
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

  async getAllChains(): Promise<ChainConfig[]> {
    try {
      const dbChains = await this.prisma.chainConfiguration.findMany();
      return dbChains.map((chain) => ({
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
      }));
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
        return [];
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
        return [];
      }
      this.logger.warn(
        `Could not load chains from database, using defaults: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return [];
  }

  async getActiveChains(): Promise<ChainConfig[]> {
    try {
      const dbChains = await this.prisma.chainConfiguration.findMany();

      console.log('Loaded chain configurations from database:', dbChains);

      return dbChains
        .filter((chain) => chain.isActive)
        .map((chain) => ({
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
        }));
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
        return [];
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
        return [];
      }
      this.logger.warn(
        `Could not load chains from database, using defaults: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return [];
  }

  async getMainnets(): Promise<ChainConfig[]> {
    const mainnets = await this.prisma.chainConfiguration.findMany({
      where: { isTestnet: false, isActive: true },
    });
    return mainnets.map((chain) => ({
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
    }));
  }

  async getTestnets(): Promise<ChainConfig[]> {
    const testnets = await this.prisma.chainConfiguration.findMany({
      where: { isTestnet: true, isActive: true },
    });
    return testnets.map((chain) => ({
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
    }));
  }

  async asyncisActiveChain(chainId: string): Promise<boolean> {
    const chain = await this.getChain(chainId);
    return chain ? chain.isActive : false;
  }

  async getChainByShortName(
    shortName: string,
  ): Promise<ChainConfig | undefined> {
    const chain = await this.prisma.chainConfiguration.findFirst({
      where: { shortName },
    });
    if (!chain) return undefined;
    return {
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
    };
  }

  async getFallbackRpc(
    chainId: string,
    failedRpc: string,
  ): Promise<string | undefined> {
    const chain = await this.getChain(chainId);
    if (!chain) return undefined;

    const rpcIndex = chain.rpcUrls.indexOf(failedRpc);
    if (rpcIndex === -1 || rpcIndex === chain.rpcUrls.length - 1) {
      return chain.rpcUrls[0];
    }
    return chain.rpcUrls[rpcIndex + 1];
  }

  async getTransactionUrl(chainId: string, txHash: string): Promise<string> {
    const chain = await this.getChain(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/tx/${txHash}`;
  }

  async getAddressUrl(chainId: string, address: string): Promise<string> {
    const chain = await this.getChain(chainId);
    if (!chain) return '';
    return `${chain.blockExplorer}/address/${address}`;
  }

  async setChainActive(chainId: string, isActive: boolean): Promise<boolean> {
    const chain = await this.prisma.chainConfiguration.findUnique({
      where: { chainId },
    });
    if (!chain) return false;

    chain.isActive = isActive;
    this.logger.log(
      `Chain ${chain.name} (${chainId}) set to ${isActive ? 'active' : 'inactive'}`,
    );
    return true;
  }
}
