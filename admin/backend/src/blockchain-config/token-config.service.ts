import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface TokenConfig {
  symbol: string;
  name: string;
  decimals: number;
  contractAddress?: string;
  isNative: boolean;
  type: 'native' | 'stablecoin' | 'utility';
}

@Injectable()
export class TokenConfigService implements OnModuleInit {
  private readonly logger = new Logger(TokenConfigService.name);
  private readonly sghsConfig: Map<string, string> = new Map();

  constructor(private readonly prisma: PrismaService) { }

  async onModuleInit() {
    await this.initializeSGHSContracts();
  }

  private async initializeSGHSContracts() {
    try {
      const sghsContracts = await this.prisma.smartContract.findMany({
        where: { isActive: true },
      });

      for (const contract of sghsContracts) {
        this.sghsConfig.set(contract.chainId, contract.contractAddress);
      }

      if (sghsContracts.length > 0) {
        this.logger.log(
          `Loaded ${sghsContracts.length} sGHS contract addresses from database`,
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
          'Cannot connect to database to load smart contracts. Service will start without contract data.',
        );
        return;
      }
      this.logger.warn('Could not load smart contracts from database');
    }
  }

  async refreshFromDatabase(): Promise<void> {
    this.sghsConfig.clear();
    await this.initializeSGHSContracts();
  }

  getSGHSConfig(chainId: string): TokenConfig {
    const contractAddress = this.sghsConfig.get(chainId);

    return {
      symbol: 'sGHS',
      name: 'Stable Ghana Cedis',
      decimals: 2,
      contractAddress,
      isNative: false,
      type: 'stablecoin',
    };
  }

  isSGHSDeployed(chainId: string): boolean {
    const address = this.sghsConfig.get(chainId);
    return !!address && address.length > 0 && address !== '0x0';
  }

  getDeployedChains(): string[] {
    return Array.from(this.sghsConfig.entries())
      .filter(
        ([, address]) => address && address.length > 0 && address !== '0x0',
      )
      .map(([chainId]) => chainId);
  }

  parseAmount(amount: string, decimals: number): bigint {
    try {
      const num = parseFloat(amount);
      if (isNaN(num) || num < 0) {
        throw new Error('Invalid amount');
      }

      const factor = 10 ** decimals;
      const smallestUnit = Math.floor(num * factor);

      return BigInt(smallestUnit);
    } catch {
      throw new Error(`Failed to parse amount: ${amount}`);
    }
  }

  isValidAmount(amount: string, decimals: number): boolean {
    try {
      const num = parseFloat(amount);
      if (isNaN(num) || num <= 0) {
        return false;
      }

      const decimalPlaces = (amount.split('.')[1] || '').length;
      if (decimalPlaces > decimals) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }

  getTokenByAddress(
    contractAddress: string,
  ): { chainId: string; config: TokenConfig } | undefined {
    for (const [chainId, address] of this.sghsConfig.entries()) {
      if (address.toLowerCase() === contractAddress.toLowerCase()) {
        return {
          chainId,
          config: this.getSGHSConfig(chainId),
        };
      }
    }
    return undefined;
  }
}
