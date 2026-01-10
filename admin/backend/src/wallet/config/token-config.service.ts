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
    this.initializeTokens();
    this.initializeSGHSContracts();
  }

  private initializeTokens() {
    // Stablecoins with different decimals
    this.tokenConfigs.set('sGHS', {
      symbol: 'sGHS',
      name: 'Stable Ghana Cedis',
      decimals: 2, // Matches real GHS (pesewas)
      isNative: false,
      type: 'stablecoin',
    });

    this.tokenConfigs.set('USDT', {
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 6, // USDT standard
      isNative: false,
      type: 'stablecoin',
    });

    this.tokenConfigs.set('USDC', {
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6, // USDC standard
      isNative: false,
      type: 'stablecoin',
    });

    this.tokenConfigs.set('DAI', {
      symbol: 'DAI',
      name: 'Dai Stablecoin',
      decimals: 18, // DAI uses 18 like ETH
      isNative: false,
      type: 'stablecoin',
    });

    this.tokenConfigs.set('BUSD', {
      symbol: 'BUSD',
      name: 'Binance USD',
      decimals: 18, // BUSD uses 18
      isNative: false,
      type: 'stablecoin',
    });
  }

  private initializeSGHSContracts() {
    // Mainnet addresses (replace with actual deployed addresses)
    this.sghsConfig.set('1', '0x...'); // Ethereum
    this.sghsConfig.set('137', process.env.SGHS_POLYGON_ADDRESS || '0x...'); // Polygon
    this.sghsConfig.set('56', process.env.SGHS_BSC_ADDRESS || '0x...'); // BSC
    this.sghsConfig.set('43114', process.env.SGHS_AVALANCHE_ADDRESS || '0x...'); // Avalanche
    this.sghsConfig.set('42161', process.env.SGHS_ARBITRUM_ADDRESS || '0x...'); // Arbitrum
    this.sghsConfig.set('10', process.env.SGHS_OPTIMISM_ADDRESS || '0x...'); // Optimism

    // Testnet addresses
    this.sghsConfig.set(
      '11155111',
      process.env.SGHS_SEPOLIA_ADDRESS || '0x...',
    ); // Sepolia
    this.sghsConfig.set('80001', process.env.SGHS_MUMBAI_ADDRESS || '0x...'); // Mumbai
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
   * Get native token configuration for a specific chain
   */
  getNativeTokenConfig(chainId: string): TokenConfig {
    const configs: Record<string, TokenConfig> = {
      // Mainnets
      '1': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '137': {
        symbol: 'MATIC',
        name: 'Polygon',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '56': {
        symbol: 'BNB',
        name: 'BNB',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '43114': {
        symbol: 'AVAX',
        name: 'Avalanche',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '42161': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '10': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '8453': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '250': {
        symbol: 'FTM',
        name: 'Fantom',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '100': {
        symbol: 'xDAI',
        name: 'xDAI',
        decimals: 18,
        isNative: true,
        type: 'native',
      },

      // Testnets
      '11155111': {
        symbol: 'ETH',
        name: 'Sepolia Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '80001': {
        symbol: 'MATIC',
        name: 'MATIC',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '97': {
        symbol: 'tBNB',
        name: 'Test BNB',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '43113': {
        symbol: 'AVAX',
        name: 'AVAX',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '421614': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '11155420': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
      '84532': {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      },
    };

    return (
      configs[chainId] || {
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        isNative: true,
        type: 'native',
      }
    );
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
