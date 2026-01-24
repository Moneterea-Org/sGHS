import {
  Injectable,
  Logger,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ethers,
  JsonRpcProvider,
  Wallet,
  Contract,
  ContractTransactionResponse,
  Overrides,
} from 'ethers';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AbiService } from 'src/blockchain-config/abi.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { FiatAccountService } from 'src/accounts/fiat-account/fiat-account.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';

export interface MintResult {
  transactionHash: string;
  blockNumber: number;
  blockHash: string;
  gasUsed: bigint;
  gasPrice: bigint;
  gasFee: string;
  status: 'success' | 'failed';
  amount: string;
  recipient: string;
  minterAllowanceUsed: string;
  remainingAllowance: string;
}

export interface MinterInfo {
  address: string;
  isMinter: boolean;
  currentAllowance: string;
  isPaused: boolean;
  isBlacklisted: boolean;
}

// Type for contract with our methods
type SGHSContract = Contract & {
  mint(
    to: string,
    amount: bigint,
    overrides?: Overrides,
  ): Promise<ContractTransactionResponse>;
  burnFrom(from: string, amount: bigint): Promise<ContractTransactionResponse>;
  isMinter(account: string): Promise<boolean>;
  minterAllowance(minter: string): Promise<bigint>;
  balanceOf(account: string): Promise<bigint>;
  paused(): Promise<boolean>;
  isBlacklisted(account: string): Promise<boolean>;
};

@Injectable()
export class tokenMintService implements OnModuleInit {
  private readonly logger = new Logger(tokenMintService.name);
  private providers: Map<string, JsonRpcProvider> = new Map();
  private sghsContracts: Map<string, SGHSContract> = new Map();
  private platformWallet: Wallet | null = null;
  private isInitialized: boolean = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly abiService: AbiService,
    private readonly auditLogsService: AuditLogsService,
    private readonly fiatAccountService: FiatAccountService,
  ) {}

  /**
   * Initialize after all modules are loaded
   * Add a small delay to ensure ChainConfigService has loaded chains from database
   */
  async onModuleInit() {
    // Wait a bit for ChainConfigService to load chains from database
    await new Promise((resolve) => setTimeout(resolve, 1000));
    this.initializeBlockchainConnections();
  }

  /**
   * Initialize blockchain providers, contracts, and platform wallet
   */
  private initializeBlockchainConnections(): void {
    try {
      const privateKey = this.configService.get<string>(
        'MASTER_MINTER_PRIVATE_KEY',
      );

      if (!privateKey) {
        this.logger.warn(
          'MASTER_MINTER_PRIVATE_KEY not configured. Token minting functionality will be disabled.',
        );
        return;
      }

      const chains = this.chainConfigService.getActiveChains();

      if (chains.length === 0) {
        this.logger.warn(
          "No active chains found. This might mean ChainConfigService hasn't loaded chains from database yet. Retrying in 2 seconds...",
        );
        // Retry after 2 seconds
        setTimeout(() => {
          this.initializeBlockchainConnections();
        }, 2000);
        return;
      }

      for (const chain of chains) {
        const provider = new JsonRpcProvider(chain.rpcUrl);
        this.providers.set(chain.chainId, provider);

        if (!this.platformWallet) {
          this.platformWallet = new Wallet(privateKey);
        }

        const sghsConfig = this.tokenConfigService.getSGHSConfig(chain.chainId);

        if (sghsConfig.contractAddress) {
          const abi = this.abiService.getAbi(
            chain.chainId,
            sghsConfig.contractAddress,
          );

          if (!abi || !Array.isArray(abi) || abi.length === 0) {
            this.logger.warn(
              `No valid ABI found for sGHS contract on ${chain.name} (${chain.chainId}) at ${sghsConfig.contractAddress}. Skipping contract initialization.`,
            );
            continue;
          }

          try {
            const contract = new Contract(
              sghsConfig.contractAddress,
              abi as ethers.InterfaceAbi,
              provider,
            ) as SGHSContract;

            this.sghsContracts.set(chain.chainId, contract);

            this.logger.log(
              `Initialized sGHS contract on ${chain.name} (${chain.chainId}) at ${sghsConfig.contractAddress}`,
            );
          } catch (contractError) {
            this.logger.error(
              `Failed to create contract instance for ${chain.name} (${chain.chainId}) at ${sghsConfig.contractAddress}:`,
              contractError,
            );
            this.logger.warn(
              `Skipping contract initialization for ${chain.name} due to contract creation error.`,
            );
            continue;
          }
        }
      }

      this.isInitialized = true;
      this.logger.log(
        `Platform wallet initialized: ${this.platformWallet?.address}`,
      );
      this.logger.log('Blockchain mint service initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize blockchain mint service:', error);
      this.logger.warn(
        'Token minting functionality will be disabled due to initialization error.',
      );
    }
  }

  /**
   * Check if the service is properly initialized
   */
  private ensureInitialized(): void {
    if (!this.isInitialized || !this.platformWallet) {
      throw new BadRequestException(
        'Token minting service is not initialized. Please configure MASTER_MINTER_PRIVATE_KEY.',
      );
    }
  }

  /**
   * Mint sGHS tokens to a user's wallet
   */
  async mintSGHS(
    userId: string,
    toAddress: string,
    amount: number,
    chainId: string,
  ): Promise<MintResult> {
    this.ensureInitialized();
    try {
      this.logger.log(
        `🔄 Initiating mint: ${amount} sGHS to ${toAddress} on chain ${chainId}`,
      );

      // Validate User
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Validate Inputs
      if (!ethers.isAddress(toAddress)) {
        throw new BadRequestException('Invalid recipient address');
      }

      if (amount <= 0) {
        throw new BadRequestException('Amount must be greater than 0');
      }

      this.logger.log(`User validation passed for ${user.email}`);

      // Get Provider & Contract
      const provider = this.providers.get(chainId);
      if (!provider) {
        throw new BadRequestException(`Chain ${chainId} not configured`);
      }

      const contract = this.sghsContracts.get(chainId);
      if (!contract) {
        throw new BadRequestException(
          `sGHS contract not deployed on chain ${chainId}`,
        );
      }

      // Connect Wallet
      const signer = this.platformWallet!.connect(provider);
      const contractWithSigner = contract.connect(signer) as SGHSContract;

      // Pre-flight Checks
      await this.performPreflightChecks(contractWithSigner, toAddress, amount);

      // Convert Amount
      const amountInSmallestUnit = ethers.parseUnits(amount.toString(), 2);

      this.logger.log(
        `💰 Minting ${amountInSmallestUnit.toString()} units (${amount} sGHS)`,
      );

      // Get Gas Price

      // Get EIP-1559 Fee Data

      const feeData = await provider.getFeeData();
      this.logger.warn('Fee data:', feeData);

      let tx: ContractTransactionResponse;
      if (
        feeData.maxFeePerGas !== null &&
        feeData.maxPriorityFeePerGas !== null
      ) {
        // EIP-1559 - add buffer to maxFeePerGas to handle base fee fluctuations
        const maxFeeWithBuffer = (feeData.maxFeePerGas * 120n) / 100n; // 20% buffer
        tx = await contractWithSigner.mint(toAddress, amountInSmallestUnit, {
          maxFeePerGas: maxFeeWithBuffer,
          maxPriorityFeePerGas: feeData.maxPriorityFeePerGas,
        });
      } else if (feeData.gasPrice) {
        // Legacy - add buffer to handle price fluctuations
        const gasPriceWithBuffer = (feeData.gasPrice * 120n) / 100n; // 20% buffer
        tx = await contractWithSigner.mint(toAddress, amountInSmallestUnit, {
          gasPrice: gasPriceWithBuffer,
        });
      } else {
        throw new BadRequestException('Unable to determine gas fees');
      }

      this.logger.log(`📤 Mint transaction sent: ${tx.hash}`);

      // Wait for Confirmation
      const receipt = await tx.wait(1);

      if (!receipt) {
        throw new BadRequestException('Transaction receipt not available');
      }

      if (receipt.status !== 1) {
        throw new BadRequestException('Mint transaction failed on blockchain');
      }

      // Get Updated Allowance
      const remainingAllowance = await contractWithSigner.minterAllowance(
        signer.address,
      );

      const result: MintResult = {
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        gasUsed: receipt.gasUsed,
        gasPrice: receipt.gasPrice || 0n,
        gasFee: ethers.formatEther(receipt.gasUsed * (receipt.gasPrice || 0n)),
        status: 'success',
        amount: amount.toString(),
        recipient: toAddress,
        minterAllowanceUsed: amount.toString(),
        remainingAllowance: ethers.formatUnits(remainingAllowance, 2),
      };

      this.logger.log(
        `Mint successful! TxHash: ${result.transactionHash}, Block: ${result.blockNumber}`,
      );
      this.logger.log(
        `📊 Remaining allowance: ${result.remainingAllowance} sGHS`,
      );

      try {
        // Audit Log
        await this.auditLogsService.createAuditLog({
          userId,
          action: 'MINT_SGHS',
          description: `Minted ${amount} sGHS to ${toAddress} on chain ${chainId}`,
          resourceId: chainId,
          status: AuditStatus.SUCCESS,
          ipAddress: '',
          userAgent: '',
        });
      } catch (auditError) {
        this.logger.error(
          'Failed to create audit log for minting:',
          auditError,
        );
      }

      // Check Low Allowance
      this.checkAndAlertLowAllowance(chainId, remainingAllowance);

      return result;
    } catch (error) {
      this.logger.error('Mint failed:', error);

      // Audit failed mint
      await this.auditLogsService.createAuditLog({
        userId,
        action: 'MINT_SGHS_FAILED',
        description: `Failed to mint ${amount} sGHS to ${toAddress} on chain ${chainId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        resourceId: chainId,
        status: AuditStatus.FAILED,
        ipAddress: '',
        userAgent: '',
      });

      if (error instanceof BadRequestException) {
        throw error;
      }

      // Handle specific blockchain errors
      if (error instanceof Error) {
        if (error.message.includes('insufficient funds')) {
          throw new BadRequestException(
            'Platform wallet has insufficient funds for gas',
          );
        }

        if (error.message.includes('nonce')) {
          throw new BadRequestException('Nonce error. Please retry.');
        }

        if (error.message.includes('execution reverted')) {
          throw new BadRequestException(
            'Smart contract execution reverted. Check minter permissions or allowance.',
          );
        }

        if (error.message.includes('exceeds allowance')) {
          throw new BadRequestException(
            'Minter allowance exhausted. Please contact support.',
          );
        }
      }

      throw new BadRequestException('Failed to mint sGHS on blockchain');
    }
  }

  /**
   * Pre-flight checks before minting
   */
  private async performPreflightChecks(
    contract: SGHSContract,
    toAddress: string,
    amount: number,
  ): Promise<void> {
    const minterAddress = this.platformWallet!.address;

    this.logger.log('🔍 Performing pre-flight checks...');

    // Check if contract is paused
    const isPaused = await contract.paused();
    if (isPaused) {
      throw new BadRequestException(
        'Contract is currently paused. Minting is disabled.',
      );
    }
    this.logger.log('Contract not paused');

    // Check if platform wallet is a minter
    const isMinter = await contract.isMinter(minterAddress);
    if (!isMinter) {
      throw new BadRequestException(
        `Platform wallet ${minterAddress} is not an authorized minter`,
      );
    }
    this.logger.log('Platform wallet is authorized minter');

    // Check minter allowance
    const allowance = await contract.minterAllowance(minterAddress);
    const allowanceNum = parseFloat(ethers.formatUnits(allowance, 2));

    this.logger.log(`📊 Current minter allowance: ${allowanceNum} sGHS`);

    if (amount > allowanceNum) {
      throw new BadRequestException(
        `Insufficient minter allowance. Required: ${amount} sGHS, Available: ${allowanceNum} sGHS`,
      );
    }
    this.logger.log('Sufficient minter allowance');

    // Check if recipient is blacklisted
    const recipientBlacklisted = await contract.isBlacklisted(toAddress);
    if (recipientBlacklisted) {
      throw new BadRequestException(
        `Recipient address ${toAddress} is blacklisted`,
      );
    }
    this.logger.log('Recipient not blacklisted');

    // Check if minter is blacklisted
    const minterBlacklisted = await contract.isBlacklisted(minterAddress);
    if (minterBlacklisted) {
      throw new BadRequestException(
        `Platform wallet ${minterAddress} is blacklisted`,
      );
    }
    this.logger.log('Platform wallet not blacklisted');

    this.logger.log('All pre-flight checks passed');
  }

  /**
   * Get minter information
   */
  async getMinterInfo(chainId: string): Promise<MinterInfo> {
    this.ensureInitialized();
    const contract = this.sghsContracts.get(chainId);
    if (!contract) {
      throw new BadRequestException(`Contract not found on chain ${chainId}`);
    }

    const minterAddress = this.platformWallet!.address;

    const [isMinter, allowance, isPaused, isBlacklisted] = await Promise.all([
      contract.isMinter(minterAddress),
      contract.minterAllowance(minterAddress),
      contract.paused(),
      contract.isBlacklisted(minterAddress),
    ]);

    return {
      address: minterAddress,
      isMinter,
      currentAllowance: ethers.formatUnits(allowance, 2),
      isPaused,
      isBlacklisted,
    };
  }

  /**
   * Check and alert if allowance is low
   */
  private checkAndAlertLowAllowance(
    chainId: string,
    remainingAllowance: bigint,
  ): void {
    const allowanceNum = parseFloat(ethers.formatUnits(remainingAllowance, 2));

    if (allowanceNum < 1000) {
      this.logger.error(
        `🚨 CRITICAL: Minter allowance very low on chain ${chainId}: ${allowanceNum} sGHS`,
      );
    } else if (allowanceNum < 10000) {
      this.logger.warn(
        `⚠️  WARNING: Minter allowance below 10,000 sGHS on chain ${chainId}: ${allowanceNum} sGHS`,
      );
    } else if (allowanceNum < 100000) {
      this.logger.log(
        `ℹ️  INFO: Minter allowance on chain ${chainId}: ${allowanceNum} sGHS`,
      );
    }
  }

  /**
   * Burn sGHS tokens (for redemption)
   */
  async burnSGHS(
    fromAddress: string,
    amount: number,
    chainId: string,
  ): Promise<MintResult> {
    this.ensureInitialized();
    try {
      this.logger.log(
        `🔥 Initiating burn: ${amount} sGHS from ${fromAddress} on chain ${chainId}`,
      );

      const provider = this.providers.get(chainId);
      if (!provider) {
        throw new BadRequestException(`Chain ${chainId} not available`);
      }

      const contract = this.sghsContracts.get(chainId);
      if (!contract) {
        throw new BadRequestException(
          `sGHS contract not deployed on chain ${chainId}`,
        );
      }

      const signer = this.platformWallet!.connect(provider);
      const contractWithSigner = contract.connect(signer) as SGHSContract;

      const amountInSmallestUnit = ethers.parseUnits(amount.toString(), 2);

      const tx = await contractWithSigner.burnFrom(
        fromAddress,
        amountInSmallestUnit,
      );

      this.logger.log(`📤 Burn transaction sent: ${tx.hash}`);

      const receipt = await tx.wait(1);

      if (!receipt || receipt.status !== 1) {
        throw new BadRequestException('Burn transaction failed');
      }

      const result: MintResult = {
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        gasUsed: receipt.gasUsed,
        gasPrice: receipt.gasPrice || 0n,
        gasFee: ethers.formatEther(receipt.gasUsed * (receipt.gasPrice || 0n)),
        status: 'success',
        amount: amount.toString(),
        recipient: fromAddress,
        minterAllowanceUsed: '0',
        remainingAllowance: '0',
      };

      this.logger.log(`Burn successful! TxHash: ${result.transactionHash}`);

      return result;
    } catch (error) {
      this.logger.error('Burn failed:', error);
      throw new BadRequestException('Failed to burn sGHS on blockchain');
    }
  }

  /**
   * Get platform wallet balance
   */
  async getPlatformWalletBalance(chainId: string): Promise<{
    nativeBalance: string;
    sghsBalance: string;
  }> {
    try {
      const provider = this.providers.get(chainId);
      if (!provider) {
        throw new BadRequestException(`Chain ${chainId} not available`);
      }

      const contract = this.sghsContracts.get(chainId);
      const walletAddress = this.platformWallet!.address;

      const nativeBalance = await provider.getBalance(walletAddress);

      let sghsBalance = '0';
      if (contract) {
        const balance = await contract.balanceOf(walletAddress);
        sghsBalance = ethers.formatUnits(balance, 2);
      }

      return {
        nativeBalance: ethers.formatEther(nativeBalance),
        sghsBalance,
      };
    } catch (error) {
      this.logger.error('Failed to get platform wallet balance:', error);
      throw error;
    }
  }

  /**
   * Check gas balance
   */
  async checkGasBalance(chainId: string): Promise<{
    balance: string;
    needsTopUp: boolean;
    minimumRequired: string;
  }> {
    const provider = this.providers.get(chainId);
    if (!provider) {
      throw new BadRequestException(`Chain ${chainId} not available`);
    }

    const balance = await provider.getBalance(this.platformWallet!.address);
    const balanceInEth = ethers.formatEther(balance);

    const minimumRequired = '0.1';
    const needsTopUp = parseFloat(balanceInEth) < parseFloat(minimumRequired);

    if (needsTopUp) {
      this.logger.warn(
        `⚠️  Low gas balance on chain ${chainId}: ${balanceInEth} (minimum: ${minimumRequired})`,
      );
    }

    return {
      balance: balanceInEth,
      needsTopUp,
      minimumRequired,
    };
  }
}
