import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AbiService implements OnModuleInit {
  private readonly logger = new Logger(AbiService.name);
  private readonly abiCache: Map<string, unknown[]> = new Map();

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.loadAbisFromDatabase();
  }

  private async loadAbisFromDatabase(): Promise<void> {
    try {
      const contracts = await this.prisma.smartContract.findMany({
        where: { isActive: true },
        select: {
          contractAddress: true,
          chainId: true,
          abi: true,
        },
      });

      for (const contract of contracts) {
        const key = `${contract.chainId}:${contract.contractAddress.toLowerCase()}`;

        // Validate and normalize ABI format
        const normalizedAbi = this.normalizeAbi(contract.abi);

        if (normalizedAbi) {
          this.abiCache.set(key, normalizedAbi);
        } else {
          this.logger.warn(
            `Invalid ABI format for contract ${contract.contractAddress} on chain ${contract.chainId}. Expected array format.`,
          );
        }
      }

      this.logger.log(
        `Loaded ${this.abiCache.size} contract ABIs from database`,
      );
    } catch (error) {
      this.logger.warn(
        'Could not load ABIs from database, cache will be empty',
        error,
      );
    }
  }

  /**
   * Normalize ABI to ensure it's in the correct format (array)
   * Handles cases where ABI might be stored as JSON string or object
   */
  private normalizeAbi(abi: unknown): unknown[] | null {
    if (!abi) {
      return null;
    }

    // If it's already an array, return it
    if (Array.isArray(abi)) {
      return abi as unknown[];
    }

    // If it's a string, try to parse it
    if (typeof abi === 'string') {
      try {
        const parsed = JSON.parse(abi) as unknown;
        if (Array.isArray(parsed)) {
          return parsed as unknown[];
        }
        this.logger.warn('Parsed ABI string is not an array');
        return null;
      } catch (error) {
        this.logger.warn('Failed to parse ABI string as JSON', error);
        return null;
      }
    }

    // If it's an object, try to extract an 'abi' property or convert to array
    if (typeof abi === 'object' && abi !== null) {
      // Check if it has an 'abi' property (common in contract artifacts)
      if ('abi' in abi && Array.isArray((abi as { abi: unknown }).abi)) {
        return (abi as { abi: unknown[] }).abi;
      }

      // If it's an object but not an array, log warning
      this.logger.warn('ABI is an object but not in expected array format');
      return null;
    }

    this.logger.warn('ABI is in an unexpected format');
    return null;
  }

  getAbi(chainId: string, contractAddress: string): unknown[] | undefined {
    const key = `${chainId}:${contractAddress.toLowerCase()}`;
    return this.abiCache.get(key);
  }

  async refreshFromDatabase(): Promise<void> {
    this.abiCache.clear();
    await this.loadAbisFromDatabase();
  }

  hasAbi(chainId: string, contractAddress: string): boolean {
    const key = `${chainId}:${contractAddress.toLowerCase()}`;
    return this.abiCache.has(key);
  }

  getAllAbis(): Map<string, unknown[]> {
    return new Map(this.abiCache);
  }
}
