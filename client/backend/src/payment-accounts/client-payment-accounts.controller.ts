import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { PaymentMethod } from '../../prisma/generated';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PaymentAccountsService } from './payment-accounts.service';

@ApiTags('Payment Accounts')
@Controller('payment-accounts')
@UseGuards(SessionAuthGuard)
@ApiBearerAuth()
export class ClientPaymentAccountsController {
  constructor(
    private readonly paymentAccountsService: PaymentAccountsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get active payment accounts' })
  @ApiResponse({ status: 200, description: 'Payment accounts retrieved' })
  @ApiQuery({ name: 'paymentMethod', required: false, enum: PaymentMethod })
  async getPaymentAccounts(
    @Query('paymentMethod') paymentMethod?: PaymentMethod,
  ) {
    return this.paymentAccountsService.getActivePaymentAccounts(paymentMethod);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single payment account' })
  @ApiResponse({ status: 200, description: 'Payment account retrieved' })
  async getPaymentAccount(@Param('id') paymentAccountId: string) {
    return this.paymentAccountsService.getPaymentAccount(paymentAccountId);
  }
}

// LIST ALL ENDPOINTS IN THIS CONTROLLER
// GET /payment-accounts
// GET /payment-accounts/:id
