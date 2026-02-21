import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChainConfigService } from 'src/blockchain-config/chain-config.service';
import { ethers } from 'ethers';
import { Request } from 'express';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { TokenConfigService } from 'src/blockchain-config/token-config.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { SetPreferredChainDto } from './dto/send-transaction.dto';
import { MailService } from 'src/mail/mail.service';
import * as crypto from 'crypto';
import { Wallet } from '@prisma/client';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);
  providers: Map<string, ethers.JsonRpcProvider> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
    private readonly chainConfigService: ChainConfigService,
    private readonly tokenConfigService: TokenConfigService,
    private readonly configService: ConfigService,
  ) {
    // Initialize providers for supported chains
    this.initializeProviders();
  }

  private initializeProviders() {
    const chains = this.chainConfigService.getAllChains();
    chains.forEach((chain) => {
      if (chain.rpcUrl) {
        this.providers.set(
          chain.chainId,
          new ethers.JsonRpcProvider(chain.rpcUrl),
        );
      }
    });
  }

  // ==========================================
  // WALLET LINKING (User provides address)
  // ==========================================

  /**
   * Link user's existing wallet address
   * User provides their MetaMask/TrustWallet/etc address
   */
  async linkWallet(
    userId: string,
    data: {
      address: string;
      preferredChainId: string; // Default chain for minting
      label?: string;
    },
    request: Request,
  ): Promise<{
    message: string;
    wallet: {
      id: string;
      address: string;
      preferredChainId: string;
      isVerified: boolean;
    };
  }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Validate address format
      if (!ethers.isAddress(data.address)) {
        throw new BadRequestException('Invalid Ethereum address');
      }

      // Normalize address (checksum)
      const address = ethers.getAddress(data.address);

      // Check if wallet address already exists (use same checksummed format as stored)
      const existingWallet = await this.prisma.wallet.findUnique({
        where: { address },
        include: { user: true },
      });

      if (existingWallet) {
        // Wallet exists and belongs to this user
        if (existingWallet.userId === userId) {
          if (existingWallet.isVerified) {
            throw new ConflictException(
              'This wallet is already linked and verified to your account',
            );
          }

          // Wallet exists but not verified - resend verification token
          const verificationToken = crypto.randomBytes(4).toString('hex'); // 8-char token
          const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

          const updatedWallet = await this.prisma.wallet.update({
            where: { id: existingWallet.id },
            data: {
              verificationToken,
              verificationTokenExpiry,
              preferredChainId: data.preferredChainId, // Update if changed
              label: data.label || existingWallet.label, // Update if provided
            },
          });

          // Resend verification email
          await this.mailService.sendWalletLinkedEmail(
            userId,
            updatedWallet,
            verificationToken,
          );

          // Audit log
          await this.auditLogsService.createAuditLog({
            userId,
            action: AuditAction.WALLET_LINKED,
            description: `Verification token resent for wallet: ${address}`,
            resource: AuditResource.WALLET,
            resourceId: updatedWallet.id,
            ipAddress,
            userAgent,
            status: AuditStatus.SUCCESS,
          });

          this.logger.log(
            `Verification token resent for user ${userId}: ${address}`,
          );

          return {
            message:
              'Verification token resent. Please check your email to verify ownership and activate.',
            wallet: {
              id: updatedWallet.id,
              address: updatedWallet.address,
              preferredChainId: updatedWallet.preferredChainId,
              isVerified: updatedWallet.isVerified,
            },
          };
        }

        // Wallet belongs to another user
        throw new ConflictException(
          'This wallet is already linked to another account',
        );
      }

      // Validate chain
      const chainConfig = this.chainConfigService.getChain(
        data.preferredChainId,
      );
      if (!chainConfig) {
        throw new BadRequestException(
          `Invalid chain ID: ${data.preferredChainId}`,
        );
      }

      // Check if sGHS is deployed on this chain
      const sghsConfig = this.tokenConfigService.getSGHSConfig(
        data.preferredChainId,
      );
      if (!sghsConfig.contractAddress) {
        throw new BadRequestException(
          `sGHS is not deployed on ${chainConfig.name}`,
        );
      }

      // Check if this is user's first wallet (set as default)
      const existingWallets = await this.prisma.wallet.count({
        where: { userId, isActive: true },
      });
      const isDefault = existingWallets === 0;

      // Create verification token and expiry
      const verificationToken = crypto.randomBytes(4).toString('hex'); // 8-char token
      const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

      // Create wallet record
      const wallet = await this.prisma.wallet.create({
        data: {
          userId,
          address,
          preferredChainId: data.preferredChainId,
          isDefault,
          isActive: true,
          isVerified: false, // Requires signature verification
          verificationToken,
          verificationTokenExpiry,
          label:
            data.label ||
            `Wallet ${address.slice(0, 6)}...${address.slice(-4)}`,
        },
      });

      // Send verification email
      await this.mailService.sendWalletLinkedEmail(
        userId,
        wallet,
        verificationToken,
      );

      // Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_LINKED,
        description: `Wallet linked: ${address} on ${chainConfig.name}`,
        resource: AuditResource.WALLET,
        resourceId: wallet.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(`Wallet linked for user ${userId}: ${address}`);

      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || '';
      const verificationUrl = `${frontendUrl}/platform/account/wallets/verify?walletId=${encodeURIComponent(wallet.id)}&token=${encodeURIComponent(verificationToken)}`;
      const isDev = this.configService.get<string>('NODE_ENV') === 'development';

      // In development, return the verification link so user can verify without email
      if (isDev) {
        this.logger.warn(
          `[DEV] Email may not be delivered. Use this link to verify: ${verificationUrl}`,
        );
      }

      const response: {
        message: string;
        wallet: { id: string; address: string; preferredChainId: string; isVerified: boolean };
        verificationLink?: string;
      } = {
        message:
          'Wallet linked successfully. Please check your email to verify ownership and activate.',
        wallet: {
          id: wallet.id,
          address: wallet.address,
          preferredChainId: wallet.preferredChainId,
          isVerified: wallet.isVerified,
        },
      };
      if (isDev) {
        response.verificationLink = verificationUrl;
      }
      return response;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_LINKED,
        description: `Failed to link wallet: ${errorMessage}`,
        resource: AuditResource.WALLET,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      this.logger.error('Failed to link wallet:', error);
      throw error;
    }
  }

  // ==========================================
  // WALLET VERIFICATION (Signature check)
  // ==========================================

  /**
   * Verify wallet ownership via signature
   * User signs a message with their wallet to prove ownership
   */
  async verifyWalletOwnership(
    userId: string,
    walletId: string,
    verificationToken: string,
    request: Request,
  ): Promise<{
    message: string;
    wallet: { id: string; address: string; isVerified: boolean };
  }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      const wallet = await this.prisma.wallet.findFirst({
        where: {
          id: walletId,
          userId,
        },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      if (wallet.isVerified) {
        throw new BadRequestException('Wallet is already verified');
      }

      // Check verification token and expiry
      if (
        wallet.verificationToken !== verificationToken ||
        !wallet.verificationTokenExpiry ||
        wallet.verificationTokenExpiry < new Date()
      ) {
        throw new BadRequestException('Invalid or expired verification token');
      }

      // If verification attempts exceed limit
      if (wallet.verificationAttempts >= 3) {
        throw new BadRequestException('Maximum verification attempts exceeded');
      }

      // Update wallet as verified
      const updatedWallet = await this.prisma.wallet.update({
        where: { id: walletId },
        data: {
          isVerified: true,
          verifiedAt: new Date(),
          verificationAttempts: { increment: 1 },
        },
      });

      // Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_VERIFIED,
        description: `Wallet verified: ${wallet.address}`,
        resource: AuditResource.WALLET,
        resourceId: wallet.id,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(`Wallet verified for user ${userId}: ${wallet.address}`);

      return {
        message: 'Wallet verified successfully',
        wallet: this.formatWalletResponse(updatedWallet),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      // Increment verification attempts
      await this.prisma.wallet
        .update({
          where: { id: walletId },
          data: { verificationAttempts: { increment: 1 } },
        })
        .catch(() => {});

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_VERIFIED,
        description: `Failed to verify wallet: ${errorMessage}`,
        resource: AuditResource.WALLET,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      this.logger.error('Failed to verify wallet:', error);
      throw error;
    }
  }

  /**
   * Resend verification code for unverified wallet
   */
  async resendVerificationCode(
    userId: string,
    walletId: string,
    request: Request,
  ): Promise<{ message: string }> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // 1. Find wallet and validate ownership
      const wallet = await this.prisma.wallet.findFirst({
        where: { id: walletId, userId, isActive: true },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      if (wallet.isVerified) {
        throw new BadRequestException('Wallet is already verified');
      }

      // 2. Rate limiting check using verificationTokenExpiry (prevent spam)
      if (wallet.verificationTokenExpiry) {
        const timeSinceLastToken =
          Date.now() - wallet.verificationTokenExpiry.getTime();
        const ONE_MINUTE = 60 * 1000;
        // If token was generated less than 1 minute ago and hasn't expired yet
        if (
          timeSinceLastToken < ONE_MINUTE &&
          wallet.verificationTokenExpiry > new Date()
        ) {
          const secondsRemaining = Math.ceil(
            (ONE_MINUTE - timeSinceLastToken) / 1000,
          );
          throw new BadRequestException(
            `Please wait ${secondsRemaining} seconds before requesting another code`,
          );
        }
      }

      // 3. Check verification attempts limit
      if (wallet.verificationAttempts >= 3) {
        throw new BadRequestException(
          'Maximum verification attempts reached. Please contact support or add a new wallet.',
        );
      }

      // 4. Generate new verification token
      const verificationToken = crypto.randomBytes(4).toString('hex');
      const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);

      // 5. Update wallet
      await this.prisma.wallet.update({
        where: { id: walletId },
        data: {
          verificationToken,
          verificationTokenExpiry,
        },
      });

      // 6. Send email
      await this.mailService.sendWalletLinkedEmail(
        userId,
        wallet,
        verificationToken,
      );

      // 7. Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_UPDATED,
        description: `Verification code resent for wallet: ${wallet.address}`,
        resource: AuditResource.WALLET,
        resourceId: walletId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(`Verification code resent for wallet ${walletId}`);

      return { message: 'Verification code resent successfully' };
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_UPDATED,
        description: `Failed to resend verification code: ${errorMessage}`,
        resource: AuditResource.WALLET,
        resourceId: walletId,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      this.logger.error('Failed to resend verification code:', error);
      throw error;
    }
  }

  // ==========================================
  // WALLET MANAGEMENT
  // ==========================================

  /**
   * Get all wallets for a user
   */
  async getUserWallets(userId: string) {
    const wallets = await this.prisma.wallet.findMany({
      where: { userId, isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return wallets.map((wallet) => this.formatWalletResponse(wallet));
  }

  /**
   * Get single wallet by ID
   */
  async getWalletById(userId: string, walletId: string) {
    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        isActive: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    return this.formatWalletResponse(wallet);
  }

  /**
   * Set wallet as default
   */
  async setDefaultWallet(userId: string, walletId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        isActive: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    if (!wallet.isVerified) {
      throw new BadRequestException('Please verify wallet ownership first');
    }

    await this.prisma.$transaction([
      // Unset all default wallets
      this.prisma.wallet.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      }),
      // Set new default
      this.prisma.wallet.update({
        where: { id: walletId },
        data: { isDefault: true },
      }),
    ]);

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.WALLET_UPDATED,
      description: `Set wallet as default: ${wallet.address}`,
      resource: AuditResource.WALLET,
      resourceId: walletId,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Default wallet updated successfully' };
  }

  /**
   * Set preferred chain for wallet
   */
  async setPreferredChain(
    userId: string,
    walletId: string,
    dto: SetPreferredChainDto,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      const wallet = await this.prisma.wallet.findFirst({
        where: {
          id: walletId,
          userId,
        },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      // Validate chain
      const chainConfig = this.chainConfigService.getChain(dto.chainId);
      if (!chainConfig) {
        throw new BadRequestException(`Invalid chain ID: ${dto.chainId}`);
      }

      // Check if sGHS is deployed on this chain
      const sghsConfig = this.tokenConfigService.getSGHSConfig(dto.chainId);
      if (!sghsConfig.contractAddress) {
        throw new BadRequestException(
          `sGHS is not deployed on ${chainConfig.name}`,
        );
      }

      await this.prisma.wallet.update({
        where: { id: walletId },
        data: { preferredChainId: dto.chainId },
      });

      // Audit log
      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_UPDATED,
        description: `Set preferred chain to ${chainConfig.name}`,
        resource: AuditResource.WALLET,
        resourceId: walletId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      this.logger.log(
        `Preferred chain set to ${chainConfig.name} for wallet ${wallet.address}`,
      );

      return { message: 'Preferred chain updated successfully' };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await this.auditLogsService.createAuditLog({
        userId,
        action: AuditAction.WALLET_UPDATED,
        description: `Failed to set preferred chain: ${errorMessage}`,
        resource: AuditResource.WALLET,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }

  /**
   * Delete (deactivate) wallet
   */
  async deleteWallet(userId: string, walletId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const wallet = await this.prisma.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        isActive: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    // Check for pending transactions
    const pendingTxCount = await this.prisma.tokenTransaction.count({
      where: {
        OR: [{ walletId: walletId }, { walletId: walletId }],
        status: { in: ['PENDING', 'PROCESSING'] },
      },
    });

    if (pendingTxCount > 0) {
      throw new BadRequestException(
        'Cannot delete wallet with pending transactions',
      );
    }

    // Soft delete
    await this.prisma.wallet.update({
      where: { id: walletId },
      data: {
        isActive: false,
        isDefault: false,
      },
    });

    // If this was default, set another wallet as default
    if (wallet.isDefault) {
      const nextWallet = await this.prisma.wallet.findFirst({
        where: {
          userId,
          isActive: true,
          isVerified: true,
          id: { not: walletId },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (nextWallet) {
        await this.prisma.wallet.update({
          where: { id: nextWallet.id },
          data: { isDefault: true },
        });
      }
    }

    // Audit log
    await this.auditLogsService.createAuditLog({
      userId,
      action: AuditAction.WALLET_DELETED,
      description: `Wallet deleted: ${wallet.address}`,
      resource: AuditResource.WALLET,
      resourceId: walletId,
      ipAddress,
      userAgent,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Wallet deleted successfully' };
  }

  private formatWalletResponse(wallet: Wallet) {
    return {
      id: wallet.id,
      address: wallet.address,
      preferredChainId: wallet.preferredChainId,
      isDefault: wallet.isDefault,
      isActive: wallet.isActive,
      isVerified: wallet.isVerified,
      label: wallet.label,
      verifiedAt: wallet.verifiedAt,
      createdAt: wallet.createdAt,
    };
  }
}
