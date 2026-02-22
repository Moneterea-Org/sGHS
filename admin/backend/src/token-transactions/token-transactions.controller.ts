import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { TokenTransactionService } from './token-transactions.service';
import { TransactionStatus, TransactionType } from '@prisma/client';
import { MintSGHSDto } from './dto/token-tx.dto';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';

@ApiTags('Token')
@Controller('transactions/token')
@UseGuards(SessionAuthGuard)
@ApiBearerAuth()
export class TransactionController {
  constructor(
    private readonly tokenTransactionService: TokenTransactionService,
  ) {}

  // MINTING ENDPOINTS

  @Post('mint')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mint sGHS tokens',
    description:
      'Mint sGHS tokens on the blockchain for user mint requests. This endpoint is intended to be called by an internal service after a mint deposit request is approved. It requires an idempotency key to prevent duplicate mints.',
  })
  @ApiResponse({ status: 200, description: 'sGHS minted successfully' })
  @ApiResponse({
    status: 409,
    description: 'Transaction already being processed or duplicate detected',
  })
  @ApiBody({ type: MintSGHSDto })
  async mintSGHS(
    @CurrentStaffId() staffId: string,
    @Body() body: MintSGHSDto,
    @Req() req: Request,
  ) {
    // Validate that idempotencyKey is provided (should be caught by DTO validation)
    if (!body.idempotencyKey) {
      throw new BadRequestException('Idempotency key is required');
    }

    return this.tokenTransactionService.mintSGHS(
      staffId,
      body.mintId,
      {
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        notes: body.notes,
      },
      String(body.idempotencyKey),
    );
  }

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
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: TransactionStatus,
  ) {
    console.log('Fetching transactions with params:', {
      limit,
      offset,
      status,
    });
    return this.tokenTransactionService.getAllMintTransactions({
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
  async getTransaction(@Param('id') id: string) {
    return this.tokenTransactionService.getMintTransactionById(id);
  }
}
