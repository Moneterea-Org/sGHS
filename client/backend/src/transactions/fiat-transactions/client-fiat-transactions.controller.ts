import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { FiatTransactionService } from './fiat-transactions.service';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import {
  CancelTransactionDto,
  TransactionQueryDto,
  LedgerQueryDto,
  DepositQueryDto,
} from './dto/fiat-transactions.dto';
import type { Request as ExpressRequest } from 'express';
import { FiatLedgerStatus, FiatLedgerType } from '@prisma/client';

@ApiTags('Fiat Transactions')
@Controller('transactions/fiat')
@ApiBearerAuth()
export class ClientFiatTransactionController {
  constructor(
    private readonly fiatTransactionService: FiatTransactionService,
  ) {}

  // User deposit transactions
  @Get('deposits')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user deposit transactions' })
  @ApiResponse({ status: 200, description: 'Deposits retrieved' })
  async getUserDeposits(
    @CurrentUserId() userId: string,
    @Query() query: DepositQueryDto,
  ): Promise<{
    deposits: {
      id: string;
      amount: number;
      currency: string;
      status: import('@prisma/client').TransactionStatus;
      paymentMethod: import('@prisma/client').PaymentMethod;
      reference: string | null;
      account: {
        id: string;
        type: string;
        provider: string;
        accountNumber: string;
        accountName: string;
      } | null;
      description: string | null;
      createdAt: Date;
      completedAt: Date | null;
      metadata: unknown;
    }[];
    total: number;
  }> {
    try {
      const result =
        await this.fiatTransactionService.getUserDepositsTransactions(
          userId,
          query.status,
        );
      return result ?? { deposits: [], total: 0 };
    } catch {
      return { deposits: [], total: 0 };
    }
  }

  @Patch('deposits/:depositId/cancel')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Cancel a pending deposit' })
  @ApiResponse({ status: 200, description: 'Deposit cancelled' })
  @ApiResponse({ status: 400, description: 'Cannot cancel deposit' })
  @ApiResponse({ status: 404, description: 'Deposit not found' })
  @ApiParam({ name: 'depositId', description: 'Deposit ID' })
  @ApiBody({ type: CancelTransactionDto })
  async cancelDeposit(
    @CurrentUserId() userId: string,
    @Param('depositId') depositId: string,
    @Body() body: CancelTransactionDto,
    @Req() request: ExpressRequest,
  ): Promise<
    | { error?: boolean; message?: string }
    | import('@prisma/client').DepositTransaction
  > {
    try {
      return await this.fiatTransactionService.cancelDeposit(
        depositId,
        userId,
        request,
        body.reason,
      );
    } catch {
      return { error: true, message: 'Failed to cancel deposit' };
    }
  }

  // ==========================================
  // BALANCE & HISTORY
  // ==========================================

  @Get('deposits/history')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get complete GHS transaction history' })
  @ApiResponse({ status: 200, description: 'Transaction history retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: FiatLedgerType })
  @ApiQuery({ name: 'direction', required: false, enum: ['CREDIT', 'DEBIT'] })
  @ApiQuery({ name: 'status', required: false, enum: FiatLedgerStatus })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getTransactionHistory(
    @CurrentUserId() userId: string,
    @Query() query: LedgerQueryDto,
  ): Promise<import('@prisma/client').DepositTransaction[]> {
    try {
      const result =
        await this.fiatTransactionService.getUserTransactionHistory(userId, {
          limit: query.limit ? Number(query.limit) : undefined,
          offset: query.offset ? Number(query.offset) : undefined,
          type: query.type as 'DEPOSIT' | 'WITHDRAWAL' | undefined,
          direction: query.direction,
          status: query.status,
          startDate: query.startDate ? new Date(query.startDate) : undefined,
          endDate: query.endDate ? new Date(query.endDate) : undefined,
        });
      return result ?? [];
    } catch {
      return [];
    }
  }

  @Get('all')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Get all transaction history',
    description:
      'Get complete transaction history including deposits, redemptions, and token transactions',
  })
  @ApiResponse({ status: 200, description: 'All transactions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['DEPOSIT', 'MINT', 'REDEEM', 'ALL'],
    description: 'Filter by transaction type',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'COMPLETED', 'FAILED', 'REJECTED', 'CANCELLED'],
  })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getAllTransactions(
    @CurrentUserId() userId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<{
    transactions: any[];
    total: number;
    limit: number;
    offset: number;
    summary: any;
  }> {
    try {
      const result = await this.fiatTransactionService.getAllTransactions(
        userId,
        {
          limit: limit ? parseInt(limit) : 20,
          offset: offset ? parseInt(offset) : 0,
          type,
          status,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        },
      );
      return (
        result ?? {
          transactions: [],
          total: 0,
          limit: 20,
          offset: 0,
          summary: {},
        }
      );
    } catch {
      return { transactions: [], total: 0, limit: 20, offset: 0, summary: {} };
    }
  }

  @Get('deposits/:fiatAccountId/history')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Get transaction history for a specific fiat account',
  })
  @ApiResponse({
    status: 200,
    description: 'Account transaction history retrieved',
  })
  @ApiResponse({ status: 404, description: 'Fiat account not found' })
  @ApiParam({ name: 'fiatAccountId', description: 'Fiat account ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: ['DEPOSIT', 'WITHDRAWAL'] })
  async getAccountTransactionHistory(
    @CurrentUserId() userId: string,
    @Param('fiatAccountId') fiatAccountId: string,
    @Query() query: TransactionQueryDto,
  ): Promise<{ transactions: any[]; pagination: any }> {
    try {
      const result =
        await this.fiatTransactionService.getAccountTransactionHistory(
          fiatAccountId,
          userId,
          {
            limit: query.limit ? Number(query.limit) : undefined,
            offset: query.offset ? Number(query.offset) : undefined,
            type: query.type as 'DEPOSIT' | 'WITHDRAWAL',
          },
        );
      return (
        result ?? {
          transactions: [],
          pagination: { total: 0, limit: 50, offset: 0, hasMore: false },
        }
      );
    } catch {
      return {
        transactions: [],
        pagination: { total: 0, limit: 50, offset: 0, hasMore: false },
      };
    }
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  @Get('/stats')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get transaction statistics' })
  @ApiResponse({ status: 200, description: 'Transaction stats retrieved' })
  async getAllTransactionStats(@CurrentUserId() userId: string): Promise<any> {
    try {
      return await this.fiatTransactionService.getTransactionStats(userId);
    } catch {
      return { error: true, message: 'Failed to get stats' };
    }
  }

  @Get('deposits/stats')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get transaction statistics' })
  @ApiResponse({ status: 200, description: 'Transaction stats retrieved' })
  async getTransactionStats(@CurrentUserId() userId: string): Promise<any> {
    try {
      return await this.fiatTransactionService.getTransactionStats(userId);
    } catch {
      return { error: true, message: 'Failed to get stats' };
    }
  }

  @Get('deposits/summary')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get transaction summary for a period' })
  @ApiResponse({ status: 200, description: 'Transaction summary retrieved' })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: ['day', 'week', 'month', 'year'],
    description: 'Time period for summary',
  })
  async getTransactionSummary(
    @CurrentUserId() userId: string,
    @Query('period') period?: 'day' | 'week' | 'month' | 'year',
  ): Promise<
    | {
        period: string;
        startDate: Date;
        endDate: Date;
        credits: { total: number; count: number };
        debits: { total: number; count: number };
        netChange: number;
      }
    | { error: true; message: string }
  > {
    try {
      return await this.fiatTransactionService.getTransactionSummary(
        userId,
        period || 'month',
      );
    } catch {
      return { error: true, message: 'Failed to get summary' };
    }
  }
}
