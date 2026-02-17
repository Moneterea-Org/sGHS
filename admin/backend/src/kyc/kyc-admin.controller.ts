import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { KycReviewService, StepStatus } from './services/kyc-review.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import express from 'express';
import { KycTier } from '@prisma/client';

@ApiTags('Admin - KYC Review')
@Controller('staff/kyc')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class KycAdminController {
  constructor(private readonly kycReviewService: KycReviewService) {}

  // ============================================================================
  // STATISTICS
  // ============================================================================

  @Get('stats')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get KYC statistics overview' })
  @ApiResponse({
    status: 200,
    description: 'KYC statistics retrieved successfully',
  })
  async getKycStats() {
    const [standardStats, businessStats, riskRatings, processingTimes] =
      await Promise.all([
        this.kycReviewService.getStandardKycStats(),
        this.kycReviewService.getBusinessKycStats(),
        this.kycReviewService.getRiskRatingDistribution(),
        this.kycReviewService.getProcessingTimeMetrics(),
      ]);

    return {
      standard: standardStats,
      business: businessStats,
      combined: {
        total: standardStats.total + businessStats.total,
        pending: standardStats.pending + businessStats.pending,
        approved: standardStats.approved + businessStats.approved,
        rejected: standardStats.rejected + businessStats.rejected,
      },
      riskRatings,
      processingTimes,
    };
  }

  // ============================================================================
  // STANDARD KYC - LISTING
  // ============================================================================

  @Get('standard/pending')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get pending standard KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Pending KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getPendingStandardKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getPendingStandardKyc(
      Number(page),
      Number(limit),
    );
  }

  @Get('standard/approved')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get approved standard KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Approved KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getApprovedStandardKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getApprovedStandardKyc(
      Number(page),
      Number(limit),
    );
  }

  @Get('standard/rejected')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get rejected standard KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Rejected KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getRejectedStandardKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getRejectedStandardKyc(
      Number(page),
      Number(limit),
    );
  }

  // ============================================================================
  // STANDARD KYC - DETAILS & ACTIONS
  // ============================================================================

  @Get('standard/:id')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get detailed standard KYC information' })
  @ApiResponse({
    status: 200,
    description: 'KYC details retrieved successfully',
  })
  @ApiParam({ name: 'id', description: 'KYC Record ID' })
  async getStandardKycDetails(@Param('id') kycRecordId: string) {
    return this.kycReviewService.getStandardKycDetails(kycRecordId);
  }

  @Post('standard/:id/approve')
  @Permissions(PERMISSIONS.APPROVE_KYC)
  @ApiOperation({
    summary: 'Approve standard KYC submission',
    description: 'Approve KYC and assign tier to user',
  })
  @ApiResponse({ status: 200, description: 'KYC approved successfully' })
  @ApiParam({ name: 'id', description: 'KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        tier: {
          type: 'string',
          example: 'TIER_1',
          description: 'Tier to assign (TIER_1, TIER_2)',
        },
        notes: {
          type: 'string',
          example: 'All documents verified',
          description: 'Optional approval notes',
        },
      },
    },
  })
  async approveStandardKyc(
    @Param('id') kycRecordId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { tier?: string; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.kycReviewService.approveKyc(
      kycRecordId,
      staffId,
      body.tier || ('TIER_1' as KycTier),
      request,
    );
  }

  @Post('standard/:id/reject')
  @Permissions(PERMISSIONS.REJECT_KYC)
  @ApiOperation({
    summary: 'Reject standard KYC submission',
    description: 'Reject KYC with reason for rejection',
  })
  @ApiResponse({ status: 200, description: 'KYC rejected successfully' })
  @ApiParam({ name: 'id', description: 'KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['reason'],
      properties: {
        reason: {
          type: 'string',
          example: 'Invalid ID document',
          description: 'Reason for rejection',
        },
        notes: {
          type: 'string',
          example: 'Document appears to be photocopy',
          description: 'Additional notes',
        },
      },
    },
  })
  async rejectStandardKyc(
    @Param('id') kycRecordId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { reason: string; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.kycReviewService.rejectKyc(
      kycRecordId,
      staffId,
      body.reason,
      request,
    );
  }

  @Patch('standard/:id/step')
  @Permissions(PERMISSIONS.UPDATE_KYC)
  @ApiOperation({
    summary: 'Update standard KYC verification step',
    description: 'Update status of a specific verification step',
  })
  @ApiResponse({ status: 200, description: 'Step updated successfully' })
  @ApiParam({ name: 'id', description: 'KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['step', 'status'],
      properties: {
        step: {
          type: 'string',
          example: 'documentValidation',
          description:
            'Step name (documentValidation, faceMatch, sanctionsScreening, addressValidation, riskScoring, approvalAudit)',
        },
        status: {
          type: 'string',
          example: 'COMPLETED',
          enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'],
          description: 'New status for the step',
        },
        notes: {
          type: 'string',
          example: 'Document verified successfully',
          description: 'Optional notes',
        },
      },
    },
  })
  async updateStandardKycStep(
    @Param('id') kycRecordId: string,
    @CurrentStaffId() staffId: string,
    @Body()
    body: {
      step: string;
      status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
      notes?: string;
    },
  ) {
    return this.kycReviewService.updateVerificationStep(
      kycRecordId,
      body.step,
      body.status as StepStatus,
      staffId,
    );
  }

  // ============================================================================
  // BUSINESS KYC - LISTING
  // ============================================================================

  @Get('business/pending')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get pending business KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Pending business KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getPendingBusinessKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getPendingBusinessKyc(
      Number(page),
      Number(limit),
    );
  }

  @Get('business/approved')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get approved business KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Approved business KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getApprovedBusinessKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getApprovedBusinessKyc(
      Number(page),
      Number(limit),
    );
  }

  @Get('business/rejected')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get rejected business KYC submissions' })
  @ApiResponse({
    status: 200,
    description: 'Rejected business KYC submissions retrieved',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getRejectedBusinessKyc(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.kycReviewService.getRejectedBusinessKyc(
      Number(page),
      Number(limit),
    );
  }

  // ============================================================================
  // BUSINESS KYC - DETAILS & ACTIONS
  // ============================================================================

  @Get('business/:id')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get detailed business KYC information' })
  @ApiResponse({
    status: 200,
    description: 'Business KYC details retrieved successfully',
  })
  @ApiParam({ name: 'id', description: 'Business KYC Record ID' })
  async getBusinessKycDetails(@Param('id') businessKycId: string) {
    return this.kycReviewService.getBusinessKycDetails(businessKycId);
  }

  @Post('business/:id/approve')
  @Permissions(PERMISSIONS.APPROVE_KYC)
  @ApiOperation({
    summary: 'Approve business KYC submission',
    description: 'Approve business KYC and assign tier',
  })
  @ApiResponse({
    status: 200,
    description: 'Business KYC approved successfully',
  })
  @ApiParam({ name: 'id', description: 'Business KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        tier: {
          type: 'string',
          example: 'TIER_3',
          description: 'Tier to assign (TIER_3, TIER_4)',
        },
        notes: {
          type: 'string',
          example: 'All business documents verified',
          description: 'Optional approval notes',
        },
      },
    },
  })
  async approveBusinessKyc(
    @Param('id') businessKycId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { tier?: string; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.kycReviewService.approveBusinessKyc(
      businessKycId,
      staffId,
      body.tier || 'TIER_3',
      request,
    );
  }

  @Post('business/:id/reject')
  @Permissions(PERMISSIONS.REJECT_KYC)
  @ApiOperation({
    summary: 'Reject business KYC submission',
    description: 'Reject business KYC with reason for rejection',
  })
  @ApiResponse({
    status: 200,
    description: 'Business KYC rejected successfully',
  })
  @ApiParam({ name: 'id', description: 'Business KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['reason'],
      properties: {
        reason: {
          type: 'string',
          example: 'Invalid business registration documents',
          description: 'Reason for rejection',
        },
        notes: {
          type: 'string',
          example: 'Registration number does not match',
          description: 'Additional notes',
        },
      },
    },
  })
  async rejectBusinessKyc(
    @Param('id') businessKycId: string,
    @CurrentStaffId() staffId: string,
    @Body() body: { reason: string; notes?: string },
    @Req() request: express.Request,
  ) {
    return this.kycReviewService.rejectBusinessKyc(
      businessKycId,
      staffId,
      body.reason,
      request,
    );
  }

  @Patch('business/:id/step')
  @Permissions(PERMISSIONS.UPDATE_KYC)
  @ApiOperation({
    summary: 'Update business KYC verification step',
    description: 'Update status of a specific business verification step',
  })
  @ApiResponse({ status: 200, description: 'Step updated successfully' })
  @ApiParam({ name: 'id', description: 'Business KYC Record ID' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['step', 'status'],
      properties: {
        step: {
          type: 'string',
          example: 'registrationVerification',
          description:
            'Step name (registrationVerification, documentsVerification, directorsVerification, uboVerification, addressVerification, sanctionsScreening, activityVerification, riskAssessment)',
        },
        status: {
          type: 'string',
          example: 'COMPLETED',
          enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'],
          description: 'New status for the step',
        },
        notes: {
          type: 'string',
          example: 'Registration verified with authorities',
          description: 'Optional notes',
        },
      },
    },
  })
  async updateBusinessKycStep(
    @Param('id') businessKycId: string,
    @CurrentStaffId() staffId: string,
    @Body()
    body: {
      step: string;
      status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
      notes?: string;
    },
  ) {
    return this.kycReviewService.updateBusinessVerificationStep(
      businessKycId,
      body.step,
      body.status as StepStatus,
      staffId,
    );
  }

  @Get('record/:id')
  @Permissions(PERMISSIONS.READ_KYC)
  @ApiOperation({ summary: 'Get KYC details by record ID (auto-detect type)' })
  @ApiResponse({
    status: 200,
    description: 'KYC details retrieved successfully',
  })
  @ApiParam({ name: 'id', description: 'KYC Record ID' })
  async getKycDetailsByRecordId(@Param('id') kycRecordId: string) {
    return this.kycReviewService.getKycDetailsByIdAny(kycRecordId);
  }
}
