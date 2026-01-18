import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { UsersModule } from 'src/users/user.module';
import { FiatTransactionsModule } from 'src/transactions/fiat-transactions/fiat-transactions.module';

@Module({
  imports: [UsersModule, FiatTransactionsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
