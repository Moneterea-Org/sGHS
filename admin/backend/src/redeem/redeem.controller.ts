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
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('Admin - Redemptions')
@Controller('staff/redemptions')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AdminRedeemController {
  constructor(private readonly redeemService: RedeemService) {}

  @Get('pending')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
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


  @Post('fees/create')
  @Permissions(PERMISSIONS.MANAGE_FEES)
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
  @Permissions(PERMISSIONS.READ_FEES)
  @ApiOperation({ summary: 'Get all fee structures' })
  async getFeeStructures() {
    return this.redeemService.getAllFeeStructures();
  }

  // Get fee structure by ID
  @Get('fees/:id')
  @Permissions(PERMISSIONS.READ_FEES)
  @ApiOperation({ summary: 'Get fee structure by ID' })
  async getFeeStructureById(@Param('id') id: string) {
    return this.redeemService.getFeeStructureById(id);
  }


  @Post(':id/confirm')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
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
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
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
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({ summary: 'Get redemption details' })
  @ApiResponse({ status: 200, description: 'Redemption details retrieved' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  async getRedemption(@Param('id') redeemId: string) {
    return this.redeemService.getRedemptionByIdAdmin(redeemId);
  }
}
