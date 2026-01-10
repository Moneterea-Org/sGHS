import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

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
export class ChainConfigService {
  private readonly logger = new Logger(ChainConfigService.name);
  private readonly chains: Map<string, ChainConfig> = new Map();
  private readonly alchemyApiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.alchemyApiKey = this.configService.get('ALCHEMY_API_KEY') || '';
    this.initializeChains();
    this.logger.log(`Initialized ${this.chains.size} blockchain networks`);

    if (this.alchemyApiKey) {
      this.logger.log('Using Alchemy for Base network');
    } else {
      this.logger.warn('No Alchemy API key found, using public RPCs');
    }
  }

  private getAlchemyRpc(network: string): string | null {
    if (!this.alchemyApiKey) return null;
    return `https://${network}.g.alchemy.com/v2/${this.alchemyApiKey}`;
  }

  private initializeChains() {
    // ==========================================
    // BASE MAINNET
    // ==========================================
    const baseAlchemyRpc = this.getAlchemyRpc('base-mainnet');
    this.chains.set('8453', {
      chainId: '8453',
      chainIdHex: '0x2105',
      name: 'Base',
      shortName: 'base',
      rpcUrl: baseAlchemyRpc || 'https://mainnet.base.org',
      rpcUrls: [
        ...(baseAlchemyRpc ? [baseAlchemyRpc] : []),
        'https://mainnet.base.org',
        'https://base.llamarpc.com',
        'https://base-rpc.publicnode.com',
      ],
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      blockExplorer: 'https://basescan.org',
      blockExplorerApi: 'https://api.basescan.org/api',
      isTestnet: false,
      isActive: false,
      gasPrice: { min: '0.01', max: '5' },
    });

    // ==========================================
    // BASE SEPOLIA TESTNET
    // ==========================================
    const baseSepoliaAlchemyRpc = this.getAlchemyRpc('base-sepolia');
    this.chains.set('84532', {
      chainId: '84532',
      chainIdHex: '0x14a34',
      name: 'Base Sepolia',
      shortName: 'base-sepolia',
      rpcUrl: baseSepoliaAlchemyRpc || 'https://sepolia.base.org',
      rpcUrls: [
        ...(baseSepoliaAlchemyRpc ? [baseSepoliaAlchemyRpc] : []),
        'https://sepolia.base.org',
        'https://base-sepolia-rpc.publicnode.com',
      ],
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      blockExplorer: 'https://sepolia.basescan.org',
      blockExplorerApi: 'https://api-sepolia.basescan.org/api',
      isTestnet: true,
      isActive: true,
      gasPrice: { min: '0.01', max: '5' },
    });

    // ==========================================
    // BSC MAINNET
    // Note: Alchemy doesn't support BSC
    // ==========================================
    this.chains.set('56', {
      chainId: '56',
      chainIdHex: '0x38',
      name: 'BNB Smart Chain',
      shortName: 'bsc',
      rpcUrl: 'https://bsc-dataseed.binance.org',
      rpcUrls: [
        'https://bsc-dataseed.binance.org',
        'https://bsc-dataseed1.binance.org',
        'https://bsc-dataseed2.binance.org',
        'https://bsc-dataseed1.defibit.io',
        'https://rpc.ankr.com/bsc',
        'https://bsc.publicnode.com',
      ],
      nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
      blockExplorer: 'https://bscscan.com',
      blockExplorerApi: 'https://api.bscscan.com/api',
      isTestnet: false,
      isActive: false,
      gasPrice: { min: '3', max: '50' },
    });

    // ==========================================
    // BSC TESTNET
    // ==========================================
    this.chains.set('97', {
      chainId: '97',
      chainIdHex: '0x61',
      name: 'BSC Testnet',
      shortName: 'bsc-testnet',
      rpcUrl: 'https://data-seed-prebsc-1-s1.binance.org:8545',
      rpcUrls: [
        'https://data-seed-prebsc-1-s1.binance.org:8545',
        'https://data-seed-prebsc-2-s1.binance.org:8545',
        'https://data-seed-prebsc-1-s2.binance.org:8545',
        'https://bsc-testnet-rpc.publicnode.com',
      ],
      nativeCurrency: { name: 'BNB', symbol: 'tBNB', decimals: 18 },
      blockExplorer: 'https://testnet.bscscan.com',
      blockExplorerApi: 'https://api-testnet.bscscan.com/api',
      isTestnet: true,
      isActive: false,
      gasPrice: { min: '10', max: '100' },
    });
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
