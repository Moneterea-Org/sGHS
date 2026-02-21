import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChainConfigService } from '../blockchain-config/chain-config.service';
import { TokenConfigService } from '../blockchain-config/token-config.service';
import {
  UpdateBlockchainSettingsDto,
  SmartContractAddressDto,
  ChainConfigDto,
} from './dto';
import { Prisma } from '@prisma/client';

export interface SmartContractAddress {
  id?: string;
  chainId: string;
  chainName: string;
  contractAddress: string;
  isTestnet: boolean;
  isActive: boolean;
}

export interface TokenConfig {
  id?: string;
  symbol: string;
  name: string;
  decimals: number;
  type: 'stablecoin' | 'native' | 'other';
  isActive: boolean;
}

export interface ChainConfig {
  id?: string;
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

export interface BlockchainSettingsResponse {
  smartContracts: SmartContractAddress[];
  tokens: TokenConfig[];
  chains: ChainConfig[];
  defaultChain: string;
}

@Injectable()
export class BlockchainSettingsService {
  private readonly logger = new Logger(BlockchainSettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
  ) {}

  async getSettings(): Promise<BlockchainSettingsResponse> {
    try {
      let settings = await this.prisma.blockchainSettings.findFirst();

      // Retrieved blockchain settings

      if (!settings) {
        const superAdmin = await this.prisma.staff.findFirst({
          where: {
            role: {
              name: 'Super Administrator',
              type: 'System',
            },
            deactivatedAt: null,
          },
          select: { id: true },
        });

        settings = await this.prisma.blockchainSettings.create({
          data: {
            defaultChain:
              process.env.BOOTSTRAP_DEFAULT_CHAIN?.trim() ?? '8453',
            createdBy: superAdmin?.id ?? null,
          } as Prisma.BlockchainSettingsUncheckedCreateInput,
        });
      }

      const smartContracts = await this.prisma.smartContract.findMany();

      // Retrieved smart contracts

      const chains = await this.prisma.chainConfiguration.findMany({
        orderBy: { chainId: 'asc' },
      });

      return {
        smartContracts: smartContracts.map((sc) => ({
          id: sc.id,
          chainId: sc.chainId,
          chainName: sc.chainName,
          contractAddress: sc.contractAddress,
          abi: sc.abi as Record<string, unknown> | unknown[],
          isTestnet: sc.isTestnet,
          isActive: sc.isActive,
        })),
        tokens: [],
        chains: chains.map((c) => ({
          id: c.id,
          chainId: c.chainId,
          chainIdHex: c.chainIdHex,
          name: c.name,
          shortName: c.shortName,
          rpcUrl: c.rpcUrl,
          rpcUrls: c.rpcUrls,
          nativeCurrency: {
            name: c.nativeCurrencyName,
            symbol: c.nativeCurrencySymbol,
            decimals: c.nativeCurrencyDecimals,
          },
          blockExplorer: c.blockExplorer,
          blockExplorerApi: c.blockExplorerApi || undefined,
          isTestnet: c.isTestnet,
          isActive: c.isActive,
          gasPrice:
            c.gasPriceMin && c.gasPriceMax
              ? { min: c.gasPriceMin, max: c.gasPriceMax }
              : undefined,
        })),
        defaultChain: settings.defaultChain,
      };
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        ('code' in error || 'message' in error)
      ) {
        const err = error as { code?: string; message?: string };
        if (
          err.code === 'P2021' ||
          err.code === '42P01' ||
          err.message?.includes('does not exist') ||
          err.message?.includes('relation') ||
          err.message?.includes('table')
        ) {
          throw new NotFoundException(
            'Blockchain settings tables not found. Please run database migrations: cd shared-database && npx prisma migrate dev',
          );
        }
      }
      throw error;
    }
  }

  async updateSettings(
    data: UpdateBlockchainSettingsDto,
    staffId: string,
  ): Promise<BlockchainSettingsResponse> {
    let settings = await this.prisma.blockchainSettings.findFirst();

    if (!settings) {
      settings = await this.prisma.blockchainSettings.create({
        data: {
          defaultChain: data.defaultChain || '8453',
          createdBy: staffId,
        },
      });
    }

    if (data.smartContracts) {
      await this.updateSmartContracts(data.smartContracts, staffId);
    }

    if (data.chains) {
      await this.updateChains(data.chains, staffId);
    }

    if (data.defaultChain !== undefined) {
      await this.prisma.blockchainSettings.update({
        where: { id: settings.id },
        data: {
          defaultChain: data.defaultChain,
          updatedBy: staffId,
        },
      });
    }

    await this.tokenConfigService.refreshFromDatabase();

    this.logger.log('Blockchain settings updated and cache refreshed');

    return this.getSettings();
  }

  private async updateSmartContracts(
    contracts: SmartContractAddressDto[],
    staffId: string,
  ): Promise<void> {
    const existingContracts = await this.prisma.smartContract.findMany();
    const existingIds = new Set(existingContracts.map((c) => c.id));
    const incomingIds = new Set(
      contracts.filter((c) => c.id).map((c) => c.id as string),
    );

    const toDelete = existingContracts.filter((c) => !incomingIds.has(c.id));
    if (toDelete.length > 0) {
      await this.prisma.smartContract.deleteMany({
        where: { id: { in: toDelete.map((c) => c.id) } },
      });
    }

    for (const contract of contracts) {
      if (contract.id && existingIds.has(contract.id)) {
        await this.prisma.smartContract.update({
          where: { id: contract.id },
          data: {
            chainId: contract.chainId,
            chainName: contract.chainName,
            contractAddress: contract.contractAddress,
            abi: contract.abi as Prisma.InputJsonValue,
            isTestnet: contract.isTestnet,
            isActive: contract.isActive,
            updatedBy: staffId,
          },
        });
      } else {
        await this.prisma.smartContract.create({
          data: {
            chainId: contract.chainId,
            chainName: contract.chainName,
            contractAddress: contract.contractAddress,
            abi: contract.abi as Prisma.InputJsonValue,
            isTestnet: contract.isTestnet,
            isActive: contract.isActive,
            createdBy: staffId,
          },
        });
      }
    }
  }

  private async updateChains(
    chains: ChainConfigDto[],
    staffId: string,
  ): Promise<void> {
    const existingChains = await this.prisma.chainConfiguration.findMany();
    const existingIds = new Set(existingChains.map((c) => c.id));
    const incomingIds = new Set(
      chains.filter((c) => c.id).map((c) => c.id as string),
    );

    const toDelete = existingChains.filter((c) => !incomingIds.has(c.id));
    if (toDelete.length > 0) {
      await this.prisma.chainConfiguration.deleteMany({
        where: { id: { in: toDelete.map((c) => c.id) } },
      });
    }

    for (const chain of chains) {
      if (chain.id && existingIds.has(chain.id)) {
        await this.prisma.chainConfiguration.update({
          where: { id: chain.id },
          data: {
            chainId: chain.chainId,
            chainIdHex: chain.chainIdHex,
            name: chain.name,
            shortName: chain.shortName,
            rpcUrl: chain.rpcUrl,
            rpcUrls: chain.rpcUrls,
            nativeCurrencyName: chain.nativeCurrency.name,
            nativeCurrencySymbol: chain.nativeCurrency.symbol,
            nativeCurrencyDecimals: chain.nativeCurrency.decimals,
            blockExplorer: chain.blockExplorer,
            blockExplorerApi: chain.blockExplorerApi,
            isTestnet: chain.isTestnet,
            isActive: chain.isActive,
            gasPriceMin: chain.gasPrice?.min,
            gasPriceMax: chain.gasPrice?.max,
            updatedBy: staffId,
          },
        });
      } else {
        await this.prisma.chainConfiguration.create({
          data: {
            chainId: chain.chainId,
            chainIdHex: chain.chainIdHex,
            name: chain.name,
            shortName: chain.shortName,
            rpcUrl: chain.rpcUrl,
            rpcUrls: chain.rpcUrls,
            nativeCurrencyName: chain.nativeCurrency.name,
            nativeCurrencySymbol: chain.nativeCurrency.symbol,
            nativeCurrencyDecimals: chain.nativeCurrency.decimals,
            blockExplorer: chain.blockExplorer,
            blockExplorerApi: chain.blockExplorerApi,
            isTestnet: chain.isTestnet,
            isActive: chain.isActive,
            gasPriceMin: chain.gasPrice?.min,
            gasPriceMax: chain.gasPrice?.max,
            createdBy: staffId,
          },
        });
      }
    }
  }
}
