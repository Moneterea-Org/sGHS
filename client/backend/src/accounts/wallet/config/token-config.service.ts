import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface TokenConfig {
  symbol: string;
  name: string;
  decimals: number;
  contractAddress?: string;
  isNative: boolean;
  type: 'native' | 'stablecoin' | 'utility';
}

@Injectable()
export class TokenConfigService {
  private readonly tokenConfigs: Map<string, TokenConfig> = new Map();
  private readonly sghsConfig: Map<string, string> = new Map(); // chainId -> contract address

  constructor(private readonly configService: ConfigService) {
    this.initializeSGHSContracts();
  }

  private initializeSGHSContracts() {
    // Mainnet addresses
    // this.sghsConfig.set('1', '0x...'); // Ethereum
    // this.sghsConfig.set('56', process.env.SGHS_BSC_ADDRESS || '0x...'); // BSC
    // this.sghsConfig.set(
    //   '8453',
    //   process.env.SGHS_BASE_SEPOLIA_ADDRESS || '0x...',
    // ); // Base

    // Testnet addresses
    this.sghsConfig.set(
      '84532',
      process.env.SGHS_BASE_SEPOLIA_ADDRESS || '0x...',
    ); // Base

    this.sghsConfig.set(
      '97',
      process.env.SGHS_BSC_TESTNET_ADDRESS || 'YOUR_DEPLOYED_CONTRACT_ADDRESS',
    ); // BSC Testnet
  }

  getSGHSConfig(chainId: string): TokenConfig {
    const contractAddress = this.sghsConfig.get(chainId);

    return {
      symbol: 'sGHS',
      name: 'Stable Ghana Cedis',
      decimals: 2, // 2 decimals like real GHS
      contractAddress,
      isNative: false,
      type: 'stablecoin',
    };
  }

  /**
   * Check if sGHS is deployed on a specific chain
   */
  isSGHSDeployed(chainId: string): boolean {
    const address = this.sghsConfig.get(chainId);
    return !!address && address.length > 0;
  }

  /**
   * Get all chains where sGHS is deployed
   */
  getDeployedChains(): string[] {
    return Array.from(this.sghsConfig.entries())
      .filter(([, address]) => address && address.length > 0)
      .map(([chainId]) => chainId);
  }

  /**
   * Parse user input amount to blockchain format (BigInt)
   */
  parseAmount(amount: string, decimals: number): bigint {
    try {
      const num = parseFloat(amount);
      if (isNaN(num) || num < 0) {
        throw new Error('Invalid amount');
      }

      // Convert to smallest unit
      const factor = 10 ** decimals;
      const smallestUnit = Math.floor(num * factor);

      return BigInt(smallestUnit);
    } catch {
      throw new Error(`Failed to parse amount: ${amount}`);
    }
  }

  /**
   * Validate token amount
   */
  isValidAmount(amount: string, decimals: number): boolean {
    try {
      const num = parseFloat(amount);
      if (isNaN(num) || num <= 0) {
        return false;
      }

      // Check decimal places don't exceed token decimals
      const decimalPlaces = (amount.split('.')[1] || '').length;
      if (decimalPlaces > decimals) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get token info by contract address
   */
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

  getTokenConfig(symbol: string): TokenConfig | undefined {
    return this.tokenConfigs.get(symbol);
  }

  /**
   * Format amount with correct decimals for display
   */
  formatAmount(amount: string, tokenSymbol: string): string {
    const config = this.getTokenConfig(tokenSymbol);
    if (!config) return amount;

    const num = parseFloat(amount);
    return num.toFixed(config.decimals);
  }

  /**
   * Parse amount to smallest unit (for blockchain)
   */
  parseToSmallestUnit(amount: string, tokenSymbol: string): bigint {
    const config = this.getTokenConfig(tokenSymbol);
    if (!config) throw new Error(`Unknown token: ${tokenSymbol}`);

    const num = parseFloat(amount);
    const factor = 10 ** config.decimals;
    return BigInt(Math.floor(num * factor));
  }

  /**
   * Format from smallest unit to decimal
   */
  formatFromSmallestUnit(amount: bigint, tokenSymbol: string): string {
    const config = this.getTokenConfig(tokenSymbol);
    if (!config) throw new Error(`Unknown token: ${tokenSymbol}`);

    const factor = 10 ** config.decimals;
    const num = Number(amount) / factor;
    return num.toFixed(config.decimals);
  }
}
