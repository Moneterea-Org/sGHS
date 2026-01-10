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
import { RedemptionMonitorService } from './redemption-monitor.service';
import { SimpleRedemptionMonitorService } from './simple-redemption-monitor.service';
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
  constructor(
    private readonly redeemService: RedeemService,
    private readonly redemptionMonitorService: RedemptionMonitorService,
    private readonly simpleRedemptionMonitorService: SimpleRedemptionMonitorService,
  ) {}

  @Get('pending')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all pending redemptions (PENDING status only)',
  })
  @ApiResponse({ status: 200, description: 'Pending redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getPendingRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getPendingRedemptions({ limit, offset });
  }

  @Get('initiated')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all initiated redemptions (AWAITING_SGHS status)',
  })
  @ApiResponse({ status: 200, description: 'Initiated redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getInitiatedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getInitiatedRedemptions({ limit, offset });
  }

  @Get('failed')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({ summary: 'Get all failed redemptions (FAILED status)' })
  @ApiResponse({ status: 200, description: 'Failed redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getFailedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getFailedRedemptions({ limit, offset });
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

  @Post(':id/check-tx')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Manually check if transaction was detected',
    description:
      'Manually trigger a check for AWAITING_SGHS redemption to see if the transaction was detected on-chain. Optionally provide a transaction hash to verify. If rate limited, will return found: false.',
  })
  @ApiResponse({ status: 200, description: 'Check completed' })
  @ApiResponse({
    status: 429,
    description:
      'Rate limit exceeded - please try again later or provide transaction hash',
  })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        txHash: {
          type: 'string',
          description:
            'Optional: Specific transaction hash to verify (recommended to avoid rate limits)',
          example: '0x...',
        },
      },
    },
    required: false,
  })
  async checkRedemptionTransaction(
    @Param('id') redeemId: string,
    @Body() body: { txHash?: string } = {},
  ) {
    try {
      if (body.txHash) {
        return this.redemptionMonitorService.checkSpecificTransaction(
          redeemId,
          body.txHash,
        );
      }
      return this.redemptionMonitorService.checkRedemptionManually(redeemId);
    } catch (error: any) {
      // Handle rate limit errors gracefully
      const isRateLimit =
        error?.code === 'BAD_DATA' ||
        error?.code === -32005 ||
        error?.message?.includes('rate limit') ||
        error?.value?.[0]?.error?.code === -32005;

      if (isRateLimit) {
        return {
          found: false,
          error:
            'Rate limit exceeded. Please try again in a few minutes or provide a transaction hash to check a specific transaction.',
        };
      }
      throw error;
    }
  }

  @Post(':id/force-check')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Force immediate check for a specific redemption',
    description:
      'Manually trigger an immediate check for an AWAITING_SGHS redemption. Useful for debugging or when automatic detection is delayed.',
  })
  @ApiResponse({ status: 200, description: 'Check completed' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  async forceCheckRedemption(@Param('id') redeemId: string) {
    try {
      // Force immediate check using simple monitor service
      const result =
        await this.simpleRedemptionMonitorService.checkRedemptionManually(
          redeemId,
        );

      if (result.found) {
        return {
          success: true,
          found: true,
          message: 'Transaction detected and redemption updated!',
          txHash: result.txHash,
          blockNumber: result.blockNumber,
        };
      }

      return {
        success: true,
        found: false,
        message: result.error || 'Transaction not found on-chain yet',
        error: result.error,
      };
    } catch (error: any) {
      return {
        success: false,
        found: false,
        error: error.message || 'Error checking redemption',
      };
    }
  }

  @Post(':id/refund')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
  @ApiOperation({
    summary: 'Manually refund tokens for a failed redemption',
    description:
      'Manually refund tokens to a user for a failed redemption. Use this when the automatic refund transaction failed.',
  })
  @ApiResponse({ status: 200, description: 'Tokens refunded successfully' })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  async refundFailedRedemption(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Req() request: express.Request,
  ) {
    return this.redeemService.refundFailedRedemption(
      redeemId,
      staffId,
      request,
    );
  }
}
