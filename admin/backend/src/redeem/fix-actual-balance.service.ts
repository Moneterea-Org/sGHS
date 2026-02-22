import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

/**
 * Service to fix balance discrepancies
 *
 * NOTE: In event-sourced system, balances are computed from transactions.
 * This service is kept for API compatibility but does not perform any operations.
 */
@Injectable()
export class FixActualBalanceService {
  private readonly logger = new Logger(FixActualBalanceService.name);

  constructor(private readonly prisma: PrismaService) {}

  async fixAllUsers(staffId: string) {
    this.logger.log('Event-sourced system - no balance tables to fix');
    return {
      message: 'Event-sourced system - balances computed from transactions',
      totalUsers: 0,
      fixed: 0,
    };
  }

  async fixUserBalance(userId: string, staffId: string) {
    this.logger.log(
      `Event-sourced system - balances computed from transactions for ${userId}`,
    );
    return {
      userId,
      message: 'Event-sourced system - balances computed from transactions',
    };
  }

  async previewDiscrepancies() {
    return {
      message: 'Event-sourced system - balances computed from transactions',
      totalUsers: 0,
      usersWithDiscrepancies: 0,
    };
  }

  async previewFix() {
    return this.previewDiscrepancies();
  }
}
