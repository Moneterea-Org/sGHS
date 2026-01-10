import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { RedeemService } from './redeem.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import express from 'express';
import { AddBurnWalletDto } from './dto/burn-wallet.dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';

@ApiTags('Admin - Redemptions')
@Controller('staff/redemptions')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AdminRedeemController {
  constructor(private readonly redeemService: RedeemService) {}

  @Get('pending')
  @Permissions('read_redeemments')
  @ApiOperation({ summary: 'Get all pending redemptions' })
  @ApiResponse({ status: 200, description: 'Pending redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getPendingRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getPendingRedemptions({ limit, offset });
  }

  // Get all burn wallets
  @Get('burn-addresses')
  @Permissions('read_burn_wallets')
  @ApiOperation({ summary: 'Get all burn wallets' })
  @ApiResponse({ status: 200, description: 'Burn wallets retrieved' })
  async getBurnWallets() {
    return this.redeemService.getBurnWalletAddresses();
  }

  // Add a burn wallet to accept redemptions
  @Post('burn-wallets/add')
  @Permissions('add_burn_wallets')
  @ApiOperation({ summary: 'Add new burn wallet for a chain' })
  @ApiResponse({ status: 201, description: 'Burn wallet added successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid data or wallet already exists',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['chainId', 'address', 'privateKey'],
      properties: {
        chainId: {
          type: 'string',
          example: '42161',
          description: 'Chain ID (e.g., 1 for Ethereum, 42161 for Arbitrum)',
        },
        address: {
          type: 'string',
          example: '0x1234567890123456789012345678901234567890',
          description: 'Burn wallet address',
        },
        privateKey: {
          type: 'string',
          example: '0xabcdef...',
          description: 'Private key for the burn wallet (will be encrypted)',
        },
      },
    },
  })
  async addBurnWallet(
    @CurrentStaffId() staffId: string,
    @Body() body: AddBurnWalletDto,
    @Req() request: express.Request,
  ) {
    return this.redeemService.addBurnWallet(body, staffId, request);
  }

  @Post('fees/create')
  @Permissions('manage_fees')
  @ApiOperation({ summary: 'Create fee structure' })
  async createFeeStructure(
    @CurrentStaffId() staffId: string,
    @Body()
    body: {
      processingFeeRate: number;
      minimumFee: number;
      maximumFee: number;
      notes?: string;
    },
  ) {
    return this.redeemService.createFeeStructure(staffId, body);
  }

  @Get('fees')
  @Permissions('read_fees')
  @ApiOperation({ summary: 'Get all fee structures' })
  async getFeeStructures() {
    return this.redeemService.getAllFeeStructures();
  }

  // Get fee structure by ID
  @Get('fees/:id')
  @Permissions('read_fees')
  @ApiOperation({ summary: 'Get fee structure by ID' })
  async getFeeStructureById(@Param('id') id: string) {
    return this.redeemService.getFeeStructureById(id);
  }

  // Deactivate a burn wallet
  @Post('burn-wallets/:walletId/toggle-status')
  @Permissions('toggle_burn_wallets')
  @ApiOperation({ summary: 'Toggle burn wallet status' })
  @ApiResponse({ status: 200, description: 'Burn wallet status toggled' })
  @ApiParam({
    name: 'walletId',
    description: 'ID of the burn wallet to toggle status',
  })
  async toggleBurnWalletStatus(
    @Param('walletId') walletId: string,
    @CurrentStaffId() staffId: string,
    @Req() request: express.Request,
  ) {
    return this.redeemService.toggleBurnWalletStatus(
      walletId,
      staffId,
      request,
    );
  }

  // Get burn wallet balance
  @Get('burn-wallets/:walletId/balance')
  @Permissions('read_burn_wallets')
  @ApiOperation({ summary: 'Get burn wallet balance' })
  @ApiResponse({ status: 200, description: 'Burn wallet balance retrieved' })
  @ApiParam({
    name: 'walletId',
    description: 'ID of the burn wallet to check balance',
  })
  async getBurnWalletBalance(@Param('walletId') walletId: string) {
    return this.redeemService.checkBurnWalletBalance(walletId);
  }

  @Post(':id/confirm')
  @Permissions('confirm_redeemments')
  @ApiOperation({
    summary: 'Confirm redemption and burn sGHS',
    description: 'Admin confirms sGHS received and burns it on blockchain',
  })
  @ApiResponse({ status: 200, description: 'sGHS burned successfully' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        confirmed: { type: 'boolean', example: true },
        notes: { type: 'string', example: 'Verified sGHS in wallet' },
      },
    },
  })
  async confirmRedemption(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { confirmed: boolean; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.redeemService.confirmRedemption(
      redeemId,
      staffId,
      body,
      request,
    );
  }

  @Post(':id/complete')
  @Permissions('complete_redeemments')
  @ApiOperation({
    summary: 'Mark redemption as completed',
    description:
      'Admin marks redemption as completed after sending GHS to user',
  })
  @ApiResponse({ status: 200, description: 'Redemption completed' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        payoutReference: { type: 'string', example: 'MTN-REF-123456' },
        notes: { type: 'string', example: 'Payout completed via MTN' },
      },
      required: ['payoutReference'],
    },
  })
  async completeRedemption(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { payoutReference: string; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.redeemService.completeRedemption(
      redeemId,
      staffId,
      body,
      request,
    );
  }

  @Get(':id')
  @Permissions('read_redeemments')
  @ApiOperation({ summary: 'Get redemption details' })
  @ApiResponse({ status: 200, description: 'Redemption details retrieved' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  async getRedemption(@Param('id') redeemId: string) {
    return this.redeemService.getRedemptionByIdAdmin(redeemId);
  }
}
