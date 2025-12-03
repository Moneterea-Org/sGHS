import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { KycService } from './kyc.service';
import { ManualReviewKycDto } from './dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { BusinessKycService } from './business-kyc.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';

@Controller('kyc')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class KycController {
  constructor(
    private readonly kycService: KycService,
    private readonly kycBusinessService: BusinessKycService,
  ) {}

  // ========== ADMIN ENDPOINTS ==========

  /**
   * Get all pending KYC submissions
   * GET /kyc/staff/pending?page=1&limit=10
   */
  @Get('staff/pending')
  @Permissions('review_kyc')
  async getPendingKyc(
    @Query('type') type?: string, // 'individual', 'business', or undefined for both
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.kycService.getPendingKyc(
      type as 'standard' | 'business' | undefined,
      Number(page),
      Number(limit),
    );
  }

  /**
   * Get all approved KYC submissions
   * GET /kyc/staff/approved?page=1&limit=10
   */
  @Get('staff/approved')
  @Permissions('review_kyc')
  async getApprovedKyc(
    @Query('type') type?: string, // 'individual', 'business', or undefined for both
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.kycService.getApprovedKyc(
      type as 'standard' | 'business' | undefined,
      Number(page),
      Number(limit),
    );
  }

  /**
   * Get all failed KYC submissions
   * GET /kyc/staff/failed?page=1&limit=10
   */
  @Get('staff/failed')
  @Permissions('review_kyc')
  async getFailedKyc(
    @Query('type') type?: string, // 'individual', 'business', or undefined for both
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.kycService.getFailedKyc(
      type as 'standard' | 'business' | undefined,
      Number(page),
      Number(limit),
    );
  }

  /**
   * Get KYC overview
   * GET /kyc/staff/overview
   */
  @Get('staff/overview')
  @Permissions('review_kyc')
  async getKycOverview(
    @Query('type') type: 'business' | 'standard' = 'standard',
  ) {
    if (type === 'business') {
      return this.kycBusinessService.getBusinessKycStats();
    }
    return this.kycService.getKycStats();
  }

  /**
   * Get KYC by id
   * GET /kyc/staff/:id
   */
  @Get('staff/:id')
  @Permissions('review_kyc')
  async getKycById(@Param('id') id: string) {
    return this.kycService.getKycDetailsForAdmin(id);
  }

  /**
   * Get pending steps for a KYC record
   * GET /kyc/staff/pending-steps/:kycRecordId
   */
  @Get('staff/pending-steps/:recordId')
  @Permissions('review_kyc')
  async getPendingSteps(
    @Param('recordId') recordId: string,
    @Query('type') type?: 'standard' | 'business',
  ) {
    if (type === 'business') {
      return this.kycBusinessService.getBusinessPendingSteps(recordId);
    }

    return this.kycService.getPendingSteps(recordId);
  }

  /**
   * Review individual KYC step
   * POST /kyc/staff/review-step/:kycRecordId
   */
  @Post('staff/review-step/:kycRecordId')
  @Permissions('review_kyc')
  @HttpCode(HttpStatus.OK)
  reviewKycStep(
    @Param('kycRecordId') kycRecordId: string,
    @Body()
    reviewDto: ManualReviewKycDto & {
      step:
        | 'documentValidation'
        | 'faceMatch'
        | 'sanctionsScreening'
        | 'addressValidation'
        | 'riskScoring'
        | 'approvalAudit';
      status: 'COMPLETED' | 'IN_PROGRESS' | 'FAILED';
    },
    @Request() req: { user: { id: string } },
  ) {
    return this.kycService.manualReviewKycStep(
      kycRecordId,
      req.user.id,
      reviewDto,
    );
  }
}
