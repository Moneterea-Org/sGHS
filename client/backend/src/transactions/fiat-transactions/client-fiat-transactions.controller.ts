import {
  Controller,
  Post,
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
  InitiateDepositDto,
  CancelTransactionDto,
  TransactionQueryDto,
  LedgerQueryDto,
  DepositQueryDto,
} from './dto/fiat-transactions.dto';
import express from 'express';
import { FiatLedgerStatus, FiatLedgerType } from '../../../prisma/generated';

@ApiTags('Fiat Transactions')
@Controller('transactions/fiat')
@ApiBearerAuth()
export class ClientFiatTransactionController {
  constructor(
    private readonly fiatTransactionService: FiatTransactionService,
  ) {}

  // ==========================================
  // DEPOSITS
  // ==========================================

  @Post('deposit/initiate')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Initiate manual deposit' })
  @ApiResponse({ status: 201, description: 'Manual deposit initiated' })
  @ApiBody({ type: InitiateDepositDto })
  async initiateManualDeposit(
    @CurrentUserId() userId: string,
    @Body() body: InitiateDepositDto,
    @Req() request: express.Request,
  ) {
    return this.fiatTransactionService.initiateManualDeposit(
      userId,
      {
        fiatAmount: body.fiatAmount,
        fiatAccountId: body.fiatAccountId,
        paymentMethod: body.paymentMethod || 'BANK_TRANSFER',
        paymentAccountId: body.paymentAccountId || '',
        referenceNumber: body.referenceNumber,
      },
      request,
    );
  }

  // User deposit transactions
  @Get('deposits')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user deposit transactions' })
  @ApiResponse({ status: 200, description: 'Deposit transactions retrieved' })
  async getUserDepositsTransactions(
    @CurrentUserId() userId: string,
    @Query() query: DepositQueryDto,
  ) {
    return this.fiatTransactionService.getUserDepositsTransactions(
      userId,
      query.status,
    );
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
    @Req() request: express.Request,
  ) {
    return this.fiatTransactionService.cancelDeposit(
      depositId,
      userId,
      request,
      body.reason,
    );
  }

  // ==========================================
  // BALANCE & HISTORY
  // ==========================================

  @Get('deposits/balance')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user GHS balance' })
  @ApiResponse({ status: 200, description: 'Balance retrieved' })
  async getBalance(@CurrentUserId() userId: string) {
    return this.fiatTransactionService.getBalance(userId);
  }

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
  ) {
    return this.fiatTransactionService.getUserTransactionHistory(userId, {
      limit: query.limit ? Number(query.limit) : undefined,
      offset: query.offset ? Number(query.offset) : undefined,
      type: query.type,
      direction: query.direction,
      status: query.status,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
    });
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
  ) {
    return this.fiatTransactionService.getAllTransactions(userId, {
      limit: limit ? parseInt(limit) : 20,
      offset: offset ? parseInt(offset) : 0,
      type,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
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
  ) {
    return this.fiatTransactionService.getAccountTransactionHistory(
      fiatAccountId,
      userId,
      {
        limit: query.limit ? Number(query.limit) : undefined,
        offset: query.offset ? Number(query.offset) : undefined,
        type: query.type as 'DEPOSIT' | 'WITHDRAWAL',
      },
    );
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  @Get('/stats')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get transaction statistics' })
  @ApiResponse({ status: 200, description: 'Transaction stats retrieved' })
  async getAllTransactionStats(@CurrentUserId() userId: string) {
    return this.fiatTransactionService.getAllTransactionStats(userId);
  }

  @Get('deposits/stats')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get transaction statistics' })
  @ApiResponse({ status: 200, description: 'Transaction stats retrieved' })
  async getTransactionStats(@CurrentUserId() userId: string) {
    return this.fiatTransactionService.getTransactionStats(userId);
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
  ) {
    return this.fiatTransactionService.getTransactionSummary(
      userId,
      period || 'month',
    );
  }
}
