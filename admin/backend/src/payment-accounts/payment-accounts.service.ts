import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentMethod, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PaymentAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * [ADMIN] Get all payment accounts with optional filters
   */
  async getAllPaymentAccounts(
    paymentMethod?: PaymentMethod,
    includeInactive?: boolean,
  ) {
    const where: Prisma.PaymentAccountWhereInput = {};

    if (paymentMethod) {
      where.type = paymentMethod;
    }

    if (!includeInactive) {
      where.isActive = true;
    }

    return this.prisma.paymentAccount.findMany({
      where,
      orderBy: [{ type: 'asc' }, { provider: 'asc' }],
    });
  }

  /**
   * Get all active payment accounts by method
   */
  async getActivePaymentAccounts(paymentMethod?: PaymentMethod) {
    const where: Prisma.PaymentAccountWhereInput = { isActive: true };

    if (paymentMethod) {
      where.type = paymentMethod;
    }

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

  /**
   * [ADMIN] Create payment account
   */
  async createPaymentAccount(data: {
    type: PaymentMethod;
    provider: string;
    accountName: string;
    accountNumber: string;
    currency?: string;
    instructions?: string;
  }) {
    // Check if account already exist
    const existingAccount = await this.prisma.paymentAccount.findFirst({
      where: {
        type: data.type,
        accountName: data.accountName,
        accountNumber: data.accountNumber,
      },
    });

    if (existingAccount) {
      throw new BadRequestException('Account already added');
    }

    return this.prisma.paymentAccount.create({
      data: {
        ...data,
        currency: data.currency || 'GHS',
      },
    });
  }

  /**
   * [ADMIN] Update payment account
   */
  async updatePaymentAccount(
    id: string,
    data: {
      provider?: string;
      accountName?: string;
      accountNumber?: string;
      isActive?: boolean;
      instructions?: string;
    },
  ) {
    return this.prisma.paymentAccount.update({
      where: { id },
      data,
    });
  }

  /**
   * Get supported banks
   */
  getSupportedBanks() {
    return this.prisma.supportedBank.findMany({
      select: { name: true, value: true },
      orderBy: { name: 'asc' },
    });
  }

  // Add supported banks
  async addSupportedBanks(banks: string[]) {
    // Normalize and ensure unique 'value' for each bank to avoid collisions
    const slug = (s: string) => s.toString().trim().toLowerCase().replace(/[^a-z0-9]+/g, '');

    for (const bank of banks) {
      const name = bank;
      const baseValue = slug(bank);
      let value = baseValue;
      let suffix = 1;
      // If a bank with this value already exists, append a numeric suffix to ensure uniqueness
      while (await this.prisma.supportedBank.findFirst({ where: { value } })) {
        suffix += 1;
        value = `${baseValue}${suffix}`;
      }

      await this.prisma.supportedBank.upsert({
        where: { value },
        update: { name },
        create: { name, value },
      });
    }

    return { message: 'Supported banks updated successfully' };
  }

  /**
   * [ADMIN] Delete payment account
   */
  async deletePaymentAccount(id: string) {
    const account = await this.prisma.paymentAccount.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException('Payment account not found');
    }

    return this.prisma.paymentAccount.delete({
      where: { id },
    });
  }

  /**
   * [ADMIN] Delete a supported bank by its value
   */
  async deleteSupportedBankByValue(value: string) {
    const bank = await this.prisma.supportedBank.findUnique({ where: { value } });
    if (!bank) {
      throw new NotFoundException('Supported bank not found');
    }
    return this.prisma.supportedBank.delete({ where: { value } });
  }
}
