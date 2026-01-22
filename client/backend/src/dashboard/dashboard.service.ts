import { Injectable } from '@nestjs/common';
import { UsersService } from 'src/users/user.service';
import { FiatTransactionService } from 'src/transactions/fiat-transactions/fiat-transactions.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly usersService: UsersService,
    private readonly fiatTransactionService: FiatTransactionService,
  ) {}

  async getSummary(userId: string) {
    const [balances, stats, depositsResult] = await Promise.all([
      this.usersService.getUserBalances(userId),
      this.fiatTransactionService.getAllTransactionStats(userId),
      this.fiatTransactionService.getUserDepositsTransactions(userId),
    ]);

    return {
      balances,
      stats,
      deposits: depositsResult.deposits,
    };
  }
}
