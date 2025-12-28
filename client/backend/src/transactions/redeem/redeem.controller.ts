import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { RedeemService } from './redeem.service';
import { RedeemStatus } from '../../../prisma/generated';

@Controller('transactions/redeem')
export class RedeemController {
  constructor(private readonly redeemService: RedeemService) {}

  // ==========================================
  // REDEMPTIONS
  // ==========================================

  @Post('initialize')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Initialize redemption - get preview',
    description: 'Step 1: Get redemption preview with fees and details',
  })
  @ApiResponse({ status: 200, description: 'Redemption preview generated' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        chainId: { type: 'string', example: '84532' },
        cryptoAmount: { type: 'number', example: 1000 },
        walletId: { type: 'string', example: 'd587a359-...' },
        fiatAccountId: { type: 'string', example: '1e718a2d-...' },
      },
    },
  })
  async initializeRedemption(
    @CurrentUserId() userId: string,
    @Body()
    body: {
      chainId: string;
      cryptoAmount: number;
      walletId: string;
      fiatAccountId: string;
    },
  ) {
    return this.redeemService.initializeRedeemTransaction(userId, body);
  }

  @Post('confirm')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Confirm redemption - get burn address',
    description: 'Step 2: User confirms and receives burn wallet address',
  })
  @ApiResponse({ status: 200, description: 'Burn address provided' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        chainId: { type: 'string', example: '84532' },
        cryptoAmount: { type: 'number', example: 1000 },
        walletId: { type: 'string', example: 'd587a359-...' },
        fiatAccountId: { type: 'string', example: '1e718a2d-...' },
      },
    },
  })
  async confirmRedemption(
    @CurrentUserId() userId: string,
    @Body()
    body: {
      chainId: string;
      cryptoAmount: number;
      walletId: string;
      fiatAccountId: string;
    },
  ) {
    return this.redeemService.confirmRedeemAndGetBurnAddress(userId, body);
  }

  @Get('redemptions/:redemptionId/status')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Check redemption status',
    description: 'Poll this endpoint to track redemption progress',
  })
  @ApiResponse({ status: 200, description: 'Redemption status retrieved' })
  @ApiParam({ name: 'redemptionId', description: 'Redemption ID' })
  async checkRedemptionStatus(
    @CurrentUserId() userId: string,
    @Param('redemptionId') redemptionId: string,
  ) {
    return this.redeemService.checkRedemptionStatus(userId, redemptionId);
  }

  @Get('burn-addresses')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({
    summary: 'Get platform burn wallet addresses for redeeming sGHS',
  })
  @ApiResponse({ status: 200, description: 'Burn wallet addresses retrieved' })
  async getBurnAddresses() {
    return this.redeemService.getBurnWalletAddresses();
  }

  @Get('redemptions')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get user redemption history' })
  @ApiResponse({ status: 200, description: 'Redemptions retrieved' })
  @ApiQuery({ name: 'status', required: false, enum: RedeemStatus })
  async getUserRedemptions(
    @CurrentUserId() userId: string,
    @Query('status') status?: RedeemStatus,
  ) {
    return this.redeemService.getUserRedemptions(userId, status);
  }

  @Get('redemptions/pending')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get pending redemptions' })
  @ApiResponse({ status: 200, description: 'Pending redemptions retrieved' })
  async getPendingRedemptions(@CurrentUserId() userId: string) {
    return this.redeemService.getUserRedemptions(userId, 'PENDING');
  }
}
