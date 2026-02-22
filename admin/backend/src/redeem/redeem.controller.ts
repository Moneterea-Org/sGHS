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
import { RedemptionArchivingService } from './redemption-archiving.service';
import { FixActualBalanceService } from './fix-actual-balance.service';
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
    private readonly redemptionArchivingService: RedemptionArchivingService,
    private readonly fixActualBalanceService: FixActualBalanceService,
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

  @Get('completed')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({ summary: 'Get all completed redemptions (COMPLETED status)' })
  @ApiResponse({ status: 200, description: 'Completed redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getCompletedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getCompletedRedemptions({ limit, offset });
  }

  @Get('burned')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all burned redemptions',
    description:
      'Get redemptions with BURNED status (burned but not yet paid out)',
  })
  @ApiResponse({ status: 200, description: 'Burned redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getBurnedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getBurnedRedemptions({ limit, offset });
  }

  // ==========================================
  // NEW REDEMPTION STATUS ENDPOINTS
  // ==========================================

  @Get('amount-mismatch')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get redemptions with amount mismatches',
    description:
      'Get SGHS_RECEIVED redemptions that require admin review due to amount mismatch (>1% difference)',
  })
  @ApiResponse({
    status: 200,
    description: 'Amount mismatch redemptions retrieved',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getAmountMismatchRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getAmountMismatchRedemptions({ limit, offset });
  }

  @Get('approved')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all approved redemptions',
    description: 'Get redemptions with APPROVED status (ready for burning)',
  })
  @ApiResponse({ status: 200, description: 'Approved redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getApprovedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getApprovedRedemptions({ limit, offset });
  }

  @Get('burning')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all burning redemptions',
    description: 'Get redemptions with BURNING status (burn in progress)',
  })
  @ApiResponse({ status: 200, description: 'Burning redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getBurningRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getBurningRedemptions({ limit, offset });
  }

  @Get('payout-initiated')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all payout initiated redemptions',
    description:
      'Get redemptions with PAYOUT_INITIATED status (awaiting completion)',
  })
  @ApiResponse({
    status: 200,
    description: 'Payout initiated redemptions retrieved',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getPayoutInitiatedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getPayoutInitiatedRedemptions({ limit, offset });
  }

  @Get('rejected')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get all rejected redemptions',
    description: 'Get redemptions with REJECTED or CANCELLED status',
  })
  @ApiResponse({ status: 200, description: 'Rejected redemptions retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getRejectedRedemptions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.redeemService.getRejectedRedemptions({ limit, offset });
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

  // ==========================================
  // RECONCILIATION ENDPOINTS
  // Must be defined BEFORE parameterized :id routes
  // ==========================================

  @Get('reconciliation/preview')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Preview balance reconciliation',
    description:
      'Shows users with balance discrepancies that need reconciliation. Does not make any changes.',
  })
  @ApiResponse({
    status: 200,
    description: 'Reconciliation preview retrieved',
  })
  async previewReconciliation() {
    return this.redeemService.previewReconciliation();
  }

  @Post('reconciliation/run')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Run balance reconciliation for all users',
    description:
      'Fixes TokenBalance and FiatBalance for all users with completed redemptions. Run this ONCE after deploying balance tracking fixes.',
  })
  @ApiResponse({
    status: 200,
    description: 'Reconciliation completed',
  })
  async runReconciliation() {
    return this.redeemService.reconcileAllRedemptionBalances();
  }

  @Post('reconciliation/user/:userId')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Reconcile balance for a single user',
    description:
      'Fixes TokenBalance and FiatBalance for a specific user based on their completed redemptions.',
  })
  @ApiParam({
    name: 'userId',
    description: 'User ID to reconcile',
  })
  @ApiResponse({
    status: 200,
    description: 'User balance reconciled',
  })
  reconcileSingleUser(@Param('userId') userId: string) {
    return this.redeemService.reconcileSingleUserBalance(userId);
  }

  // ==========================================
  // ACTUAL BALANCE FIX ENDPOINTS
  // ==========================================

  @Get('balance-fix/preview')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Preview actualBalance fix',
    description:
      'Shows users with negative or zero actualBalance but positive netPlatformBalance. Does not make any changes.',
  })
  @ApiResponse({
    status: 200,
    description: 'Preview of users needing actualBalance fix',
  })
  async previewActualBalanceFix() {
    return this.fixActualBalanceService.previewFix();
  }

  @Post('balance-fix/run')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Fix actualBalance for all users',
    description:
      'Fixes actualBalance by setting it to netPlatformBalance for users where actualBalance is negative or zero but netPlatformBalance is positive. This fixes the issue where actualBalance was not updated during minting.',
  })
  @ApiResponse({
    status: 200,
    description: 'ActualBalance fix completed',
  })
  async runActualBalanceFix(@CurrentStaffId() staffId: string) {
    return this.fixActualBalanceService.fixAllUsers(staffId);
  }

  @Post('balance-fix/user/:userId')
  @Permissions(PERMISSIONS.COMPLETE_REDEMPTIONS)
  @ApiOperation({
    summary: 'Fix actualBalance for a single user',
    description:
      'Fixes actualBalance for a specific user by setting it to netPlatformBalance if actualBalance is invalid.',
  })
  @ApiParam({
    name: 'userId',
    description: 'User ID to fix',
  })
  @ApiResponse({
    status: 200,
    description: 'User actualBalance fixed',
  })
  async fixSingleUserBalance(
    @Param('userId') userId: string,
    @CurrentStaffId() staffId: string,
  ) {
    return this.fixActualBalanceService.fixUserBalance(userId, staffId);
  }

  // ==========================================
  // AMOUNT MISMATCH REVIEW
  // ==========================================

  @Post(':id/review-amount-mismatch')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
  @ApiOperation({
    summary: 'Review amount mismatch',
    description:
      'Admin reviews and decides on redemptions with amount mismatches (overpayment or underpayment). ' +
      'Action options: ACCEPT (accept mismatched amount), REJECT (cancel redemption), REFUND (accept with refund of difference)',
  })
  @ApiResponse({ status: 200, description: 'Amount mismatch reviewed' })
  @ApiResponse({
    status: 400,
    description: 'Redemption does not require review or invalid action',
  })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['ACCEPT', 'REJECT', 'REFUND'],
          example: 'ACCEPT',
          description:
            'ACCEPT: accept the received amount; REJECT: cancel redemption; REFUND: accept with refund of difference',
        },
        notes: {
          type: 'string',
          example: 'User overpaid by 50 sGHS, accepting full amount',
        },
      },
    },
  })
  async reviewAmountMismatch(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { action: 'ACCEPT' | 'REJECT' | 'REFUND'; notes?: string },
  ) {
    return this.redeemService.reviewAmountMismatch(
      redeemId,
      staffId,
      body.action,
      body.notes,
    );
  }

  // ==========================================
  // PARAMETERIZED :id ROUTES (must be last)
  // ==========================================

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
        payoutProvider: { type: 'string', example: 'MTN Mobile Money' },
        payoutDate: {
          type: 'string',
          format: 'date-time',
          example: '2026-01-25T12:00:00Z',
        },
        notes: { type: 'string', example: 'Payout completed via MTN' },
      },
      required: ['payoutReference'],
    },
  })
  async completeRedemption(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Body()
    body: {
      payoutReference: string;
      payoutProvider?: string;
      payoutDate?: string;
      notes?: string;
    },
    @Req() request: express.Request,
  ) {
    return this.redeemService.completeRedemption(
      redeemId,
      staffId,
      {
        payoutReference: body.payoutReference,
        payoutProvider: body.payoutProvider,
        payoutDate: body.payoutDate ? new Date(body.payoutDate) : undefined,
        notes: body.notes,
      },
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

  @Post(':id/cancel')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
  @ApiOperation({
    summary: 'Cancel a redemption',
    description:
      'Cancel a redemption that is in AWAITING_SGHS, SGHS_RECEIVED, or APPROVED status.',
  })
  @ApiResponse({
    status: 200,
    description: 'Redemption cancelled successfully',
  })
  @ApiParam({ name: 'id', description: 'Redemption ID' })
  async cancelRedemption(
    @Param('id') redeemId: string,
    @CurrentStaffId() staffId: string,
    @Req() request: express.Request,
  ) {
    return this.redeemService.cancelRedemption(redeemId, staffId, request);
  }

  // ARCHIVING ENDPOINTS

  @Post('archive/auto')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
  @ApiOperation({
    summary: 'Auto-archive old initiated redemptions',
    description:
      'Automatically archive initiated redemptions older than specified days',
  })
  @ApiResponse({
    status: 200,
    description: 'Redemptions archived successfully',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        olderThanDays: {
          type: 'number',
          default: 30,
          description: 'Archive redemptions older than this many days',
        },
      },
    },
  })
  async autoArchiveRedemptions(
    @CurrentStaffId() staffId: string,
    @Body() body: { olderThanDays?: number } = {},
  ) {
    const olderThanDays = body.olderThanDays || 30;
    return this.redemptionArchivingService.archiveOldInitiatedRedemptions(
      olderThanDays,
      staffId,
    );
  }

  @Post('archive/manual')
  @Permissions(PERMISSIONS.CONFIRM_REDEMPTIONS)
  @ApiOperation({
    summary: 'Manually archive specific redemptions',
    description:
      'Archive specific initiated redemptions by providing their IDs',
  })
  @ApiResponse({
    status: 200,
    description: 'Redemptions archived successfully',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        redemptionIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of redemption IDs to archive',
        },
        reason: {
          type: 'string',
          description: 'Reason for archiving',
          example: 'Manual cleanup by admin',
        },
      },
      required: ['redemptionIds', 'reason'],
    },
  })
  async manualArchiveRedemptions(
    @CurrentStaffId() staffId: string,
    @Body() body: { redemptionIds: string[]; reason: string },
  ) {
    return this.redemptionArchivingService.archiveSpecificRedemptions(
      body.redemptionIds,
      body.reason,
      staffId,
    );
  }

  @Get('archive/stats')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Get archiving statistics',
    description:
      'Get statistics about how many initiated redemptions could be archived',
  })
  @ApiResponse({ status: 200, description: 'Archiving statistics retrieved' })
  async getArchivingStats() {
    return this.redemptionArchivingService.getArchivingStats();
  }

  @Get('archive/preview')
  @Permissions(PERMISSIONS.READ_REDEMPTIONS)
  @ApiOperation({
    summary: 'Preview redemptions that would be archived',
    description:
      'Get a preview of redemptions that would be archived with the current settings',
  })
  @ApiResponse({ status: 200, description: 'Archiving preview retrieved' })
  @ApiQuery({
    name: 'olderThanDays',
    required: false,
    type: Number,
    description: 'Days threshold (default: 30)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Max results to return (default: 50)',
  })
  async getArchivingPreview(
    @Query('olderThanDays') olderThanDays?: number,
    @Query('limit') limit?: number,
  ) {
    return this.redemptionArchivingService.getArchivableRedemptionsPreview(
      olderThanDays || 30,
      limit || 50,
    );
  }
}
