import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChainConfigService } from './chain-config.service';
import { TokenConfigService } from './token-config.service';
import { SetupWalletsDto, VerifyWalletsDto } from './dto/wallet-setup.dto';

export interface WalletStatus {
  address: string;
  isMinter: boolean;
  allowance: string;
  canMint: boolean;
  canBurn: boolean;
}

export interface ChainWalletStatus {
  chainId: string;
  chainName: string;
  isTestnet: boolean;
  contractAddress: string | null;
  masterMinter: string | null;
  mintWallet: WalletStatus | null;
  burnWallet: WalletStatus | null;
}

export interface SetupWalletsResult {
  success: boolean;
  message: string;
  chainId: string;
  mintWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
  };
  burnWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
  };
}

const TOKEN_ABI = [
  'function masterMinter() external view returns (address)',
  'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
  'function isMinter(address account) external view returns (bool)',
  'function minterAllowance(address minter) external view returns (uint256)',
  'function owner() external view returns (address)',
];

@Injectable()
export class WalletSetupService {
  private readonly logger = new Logger(WalletSetupService.name);
  private readonly providers: Map<string, ethers.Provider> = new Map();

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
  ) {}

  private getProvider(chainId: string): ethers.Provider {
    const cached = this.providers.get(chainId);
    if (cached) {
      return cached;
    }

    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${chainId} not found`);
    }

    const rpcUrl =
      chain.rpcUrls && chain.rpcUrls.length > 0
        ? chain.rpcUrls[0]
        : chain.rpcUrl;

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    this.providers.set(chainId, provider);
    return provider;
  }

  private getMasterMinterPrivateKey(chainId: string): string {
    const chainSpecificKey = this.configService.get<string>(
      `MASTER_MINTER_PRIVATE_KEY_${chainId}`,
    );
    if (chainSpecificKey) {
      return chainSpecificKey;
    }

    const defaultKey = this.configService.get<string>(
      'DEPLOYER_PRIVATE_KEY_ONE',
    );
    if (!defaultKey) {
      throw new BadRequestException(
        `Master minter private key not configured for chain ${chainId}. ` +
          `Set MASTER_MINTER_PRIVATE_KEY_${chainId} or DEPLOYER_PRIVATE_KEY_ONE in environment variables.`,
      );
    }

    return defaultKey;
  }

  private async getContractInstance(
    chainId: string,
    contractAddress: string,
  ): Promise<ethers.Contract> {
    const provider = this.getProvider(chainId);
    const masterMinterKey = this.getMasterMinterPrivateKey(chainId);
    const masterMinterWallet = new ethers.Wallet(masterMinterKey, provider);

    return new ethers.Contract(contractAddress, TOKEN_ABI, masterMinterWallet);
  }

  private async getWalletStatus(
    chainId: string,
    contractAddress: string,
    walletAddress: string,
  ): Promise<WalletStatus> {
    const contract = await this.getContractInstance(chainId, contractAddress);

    const [isMinter, allowanceBigInt] = await Promise.all([
      contract.isMinter(walletAddress) as Promise<boolean>,
      contract.minterAllowance(walletAddress) as Promise<bigint>,
    ]);

    const tokenConfig = this.tokenConfigService.getSGHSConfig(chainId);
    const allowance = ethers.formatUnits(allowanceBigInt, tokenConfig.decimals);
    const canMint = isMinter && allowanceBigInt > 0n;
    const canBurn = isMinter;

    return {
      address: walletAddress.toLowerCase(),
      isMinter,
      allowance,
      canMint,
      canBurn,
    };
  }

  async getChainWalletStatus(chainId: string): Promise<ChainWalletStatus> {
    const chain = this.chainConfigService.getChain(chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${chainId} not found`);
    }

    const contractAddress =
      this.tokenConfigService.getSGHSConfig(chainId).contractAddress;

    if (!contractAddress) {
      return {
        chainId,
        chainName: chain.name,
        isTestnet: chain.isTestnet,
        contractAddress: null,
        masterMinter: null,
        mintWallet: null,
        burnWallet: null,
      };
    }

    let masterMinter: string | null = null;
    try {
      const contract = await this.getContractInstance(chainId, contractAddress);
      masterMinter = (await contract.masterMinter()) as string;
    } catch (error) {
      this.logger.warn(
        `Failed to get master minter for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let burnWallet: { address: string } | null = null;
    try {
      burnWallet = await this.prisma.burnWallet.findFirst({
        where: {
          chainId,
          isActive: true,
        },
        select: {
          address: true,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to query burn wallet for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const mintWalletAddress =
      this.configService.get<string>(`MINT_WALLET_${chainId}`) ||
      this.configService.get<string>('MINT_WALLET');

    let mintWalletStatus: WalletStatus | null = null;
    let burnWalletStatus: WalletStatus | null = null;

    if (mintWalletAddress) {
      try {
        mintWalletStatus = await this.getWalletStatus(
          chainId,
          contractAddress,
          mintWalletAddress,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to get mint wallet status for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (burnWallet?.address) {
      try {
        burnWalletStatus = await this.getWalletStatus(
          chainId,
          contractAddress,
          burnWallet.address,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to get burn wallet status for chain ${chainId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return {
      chainId,
      chainName: chain.name,
      isTestnet: chain.isTestnet,
      contractAddress,
      masterMinter: masterMinter?.toLowerCase() || null,
      mintWallet: mintWalletStatus,
      burnWallet: burnWalletStatus,
    };
  }

  async getAllChainsWalletStatus(): Promise<ChainWalletStatus[]> {
    const activeChains = this.chainConfigService.getActiveChains();
    const results: ChainWalletStatus[] = [];

    for (const chain of activeChains) {
      try {
        const status = await this.getChainWalletStatus(chain.chainId);
        results.push(status);
      } catch (error) {
        this.logger.error(
          `Failed to get wallet status for chain ${chain.chainId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return results;
  }

  async verifyWallets(dto: VerifyWalletsDto): Promise<{
    chainId: string;
    contractAddress: string;
    masterMinter: string;
    mintWallet: WalletStatus;
    burnWallet: WalletStatus;
  }> {
    try {
      const chain = this.chainConfigService.getChain(dto.chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${dto.chainId} not found`);
    }

    const contractAddress = this.tokenConfigService.getSGHSConfig(
      dto.chainId,
    ).contractAddress;

    if (!contractAddress) {
      throw new NotFoundException(
        `sGHS contract not deployed on chain ${dto.chainId}`,
      );
    }

    const contract = await this.getContractInstance(
      dto.chainId,
      contractAddress,
    );
    const masterMinter = (await contract.masterMinter()) as string;

    const [mintWallet, burnWallet] = await Promise.all([
      this.getWalletStatus(dto.chainId, contractAddress, dto.mintWalletAddress),
      this.getWalletStatus(dto.chainId, contractAddress, dto.burnWalletAddress),
    ]);

    return {
      chainId: dto.chainId,
      contractAddress,
      masterMinter: masterMinter.toLowerCase(),
      mintWallet,
      burnWallet,
    };
  } catch {
    throw new BadRequestException('Failed to verify wallets');
  }
  }

  async setupWallets(dto: SetupWalletsDto): Promise<SetupWalletsResult> {
    const chain = this.chainConfigService.getChain(dto.chainId);
    if (!chain) {
      throw new NotFoundException(`Chain ${dto.chainId} not found`);
    }

    const contractAddress = this.tokenConfigService.getSGHSConfig(
      dto.chainId,
    ).contractAddress;

    if (!contractAddress) {
      throw new NotFoundException(
        `sGHS contract not deployed on chain ${dto.chainId}`,
      );
    }

    if (
      dto.mintWalletAddress.toLowerCase() ===
      dto.burnWalletAddress.toLowerCase()
    ) {
      throw new BadRequestException(
        'Mint wallet and burn wallet must be different addresses',
      );
    }

    const contract = await this.getContractInstance(
      dto.chainId,
      contractAddress,
    );
    const provider = this.getProvider(dto.chainId);
    const masterMinterKey = this.getMasterMinterPrivateKey(dto.chainId);
    const masterMinterWallet = new ethers.Wallet(masterMinterKey, provider);

    const currentMasterMinter = (await contract.masterMinter()) as string;
    if (
      currentMasterMinter.toLowerCase() !==
      masterMinterWallet.address.toLowerCase()
    ) {
      throw new BadRequestException(
        `Current account (${masterMinterWallet.address}) is not the master minter. ` +
          `Master minter is ${currentMasterMinter}. ` +
          `Please use the correct master minter private key.`,
      );
    }

    const tokenConfig = this.tokenConfigService.getSGHSConfig(dto.chainId);
    const mintAllowanceBigInt = ethers.parseUnits(
      dto.mintAllowance,
      tokenConfig.decimals,
    );
    const burnAllowanceBigInt = 0n;

    const mintTx = await contract.configureMinter(
      dto.mintWalletAddress,
      mintAllowanceBigInt,
    );
    await mintTx.wait();

    const burnTx = await contract.configureMinter(
      dto.burnWalletAddress,
      burnAllowanceBigInt,
    );
    await burnTx.wait();

    const [mintWallet, burnWallet] = await Promise.all([
      this.getWalletStatus(dto.chainId, contractAddress, dto.mintWalletAddress),
      this.getWalletStatus(dto.chainId, contractAddress, dto.burnWalletAddress),
    ]);

    this.logger.log(
      `Wallets configured for chain ${dto.chainId}: ` +
        `Mint wallet ${dto.mintWalletAddress} (allowance: ${mintWallet.allowance} sGHS), ` +
        `Burn wallet ${dto.burnWalletAddress} (allowance: ${burnWallet.allowance} sGHS)`,
    );

    return {
      success: true,
      message: 'Wallets configured successfully',
      chainId: dto.chainId,
      mintWallet: {
        address: mintWallet.address,
        isMinter: mintWallet.isMinter,
        allowance: mintWallet.allowance,
      },
      burnWallet: {
        address: burnWallet.address,
        isMinter: burnWallet.isMinter,
        allowance: burnWallet.allowance,
      },
    };
  }
}
