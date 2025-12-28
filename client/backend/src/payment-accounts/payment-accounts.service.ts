import { Injectable, NotFoundException } from '@nestjs/common';
import { PaymentMethod, Prisma } from '../../prisma/generated';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PaymentAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all active payment accounts by method
   */
  async getActivePaymentAccounts(paymentMethod?: PaymentMethod) {
    const where: Prisma.PaymentAccountWhereInput = { isActive: true };

    if (paymentMethod) {
      where.type = paymentMethod;
    }

    console.log('Fetching payment accounts with filter:', where);

    return this.prisma.paymentAccount.findMany({
      where,
      orderBy: { provider: 'asc' },
      select: {
        id: true,
        type: true,
        provider: true,
        accountName: true,
        accountNumber: true,
        currency: true,
        instructions: true,
      },
    });
  }

  /**
   * Get single payment account
   */
  async getPaymentAccount(paymentAccountId: string) {
    const account = await this.prisma.paymentAccount.findUnique({
      where: { id: paymentAccountId },
    });

    if (!account) {
      throw new NotFoundException('Payment account not found');
    }

    return account;
  }
}
