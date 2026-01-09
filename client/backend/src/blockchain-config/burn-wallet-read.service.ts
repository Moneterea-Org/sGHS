import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

/**
 * Read-only service for clients to access burn wallet addresses
 * Clients should only be able to view burn wallet addresses, not manage them
 */
@Injectable()
export class BurnWalletReadService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get burn wallet address for a specific chain
   */
  async getBurnWalletAddress(chainId: string): Promise<string | null> {
    const burnWallet = await this.prisma.burnWallet.findFirst({
      where: {
        chainId,
        isActive: true,
      },
      select: {
        address: true,
      },
    });

    return burnWallet?.address || null;
  }

  /**
   * Get all active burn wallet addresses
   */
  async getBurnWalletAddresses() {
    const burnWallets = await this.prisma.burnWallet.findMany({
      where: {
        isActive: true,
      },
      select: {
        chainId: true,
        chainName: true,
        address: true,
        id: true,
        isActive: true,
      },
      orderBy: {
        chainName: 'asc',
      },
    });

    return burnWallets.map((wallet) => ({
      walletId: wallet.id,
      chainId: wallet.chainId,
      chainName: wallet.chainName,
      address: wallet.address,
      isActive: wallet.isActive,
      qrCode: `ethereum:${wallet.address}`,
      instructions: [
        `Send sGHS to this address on ${wallet.chainName}`,
        'Only send sGHS tokens - no other tokens',
        'Send from your verified wallet',
        'We will process your redemption within 1-3 business days',
      ],
    }));
  }
}
