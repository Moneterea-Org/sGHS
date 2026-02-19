import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { TokenTransactionService } from './token-transactions.service';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import express from 'express';
import {
  PaymentMethod,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { MintSGHSDto } from './dto/token-tx.dto';

@ApiTags('Token')
@Controller('transactions/token')
@UseGuards(SessionAuthGuard)
@ApiBearerAuth()
export class TransactionController {
  constructor(
    private readonly tokenTransactionService: TokenTransactionService,
  ) {}

  // ==========================================
  // MINTING ENDPOINTS
  // ==========================================

  @Post('initiate-mint')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Initiate minting of sGHS tokens',
    description:
      'Convert your GHS balance to sGHS tokens on blockchain. Requires idempotency key to prevent duplicate mints.',
  })
  @ApiResponse({ status: 200, description: 'sGHS mint initiated successfully' })
  @ApiResponse({
    status: 400,
    description: 'Insufficient balance or invalid parameters',
  })
  @ApiResponse({ status: 404, description: 'Wallet not found or not verified' })
  @ApiResponse({
    status: 409,
    description: 'Transaction already being processed or duplicate detected',
  })
  @ApiBody({ type: MintSGHSDto })
  async initiateMintSGHS(
    @CurrentUserId() userId: string,
    @Body() body: MintSGHSDto,
    @Req() req: express.Request,
  ) {
    // Validate that idempotencyKey is provided (should be caught by DTO validation)
    if (!body.idempotencyKey) {
      throw new BadRequestException('Idempotency key is required');
    }

    return this.tokenTransactionService.initiateMintSGHS(
      userId,
      body.walletId,
      body.chainId,
      Number(body.amount),
      body.fiatAccountId,
      body.paymentMethod as PaymentMethod,
      String(body.paymentAccountId),
      body.depositReference,
      {
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
      },
      String(body.idempotencyKey),
    );
  }

  // ==========================================
  // GENERAL TRANSACTION ENDPOINTS
  // ==========================================
  @Get('mints')
  @ApiOperation({
    summary: 'Get all mint transactions',
    description: 'Get paginated list of all your sGHS transactions',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'status', required: false, enum: TransactionStatus })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: TransactionType,
    description: 'Filter by transaction type',
  })
  @ApiResponse({ status: 200, description: 'Transactions retrieved' })
  async getAllTransactions(
    @CurrentUserId() userId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: TransactionStatus,
  ) {
    return this.tokenTransactionService.getAllMintTransactions(userId, {
      limit: limit ? parseInt(limit) : 20,
      offset: offset ? parseInt(offset) : 0,
      status,
    });
  }

  @Get('mints/:id')
  @ApiOperation({
    summary: 'Get mint transaction details',
    description: 'Get detailed information about a specific transaction',
  })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Transaction details retrieved' })
  @ApiResponse({ status: 404, description: 'Transaction not found' })
  async getTransaction(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.tokenTransactionService.getMintTransactionById(id, userId);
  }
}
