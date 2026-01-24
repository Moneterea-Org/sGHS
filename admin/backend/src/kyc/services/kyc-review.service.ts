import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service';
import {
  VerificationStepStatus,
  KycStatus,
  KycTier,
  Prisma,
  KycRecord,
  BusinessKycRecord,
} from '@prisma/client';
import { AuditLogsService } from '../../auditlogs/auditlogs.service';
import { AuditAction } from '../../auditlogs/constants/audit-actions';
import { AuditResource } from '../../auditlogs/constants/audit-resources';
import { AuditStatus } from '../../auditlogs/constants/audit-severity';
import {
  KycEventType,
  KycApprovedEvent,
  KycRejectedEvent,
  KycType,
} from '../events/kyc.events';
import type { Request } from 'express';

/**
 * KYC Review Service (Admin Backend)
 *
 * Handles all KYC review operations by admin staff:
 * - View pending/approved/rejected KYC submissions
 * - Approve/reject standard and business KYC
 * - Update verification steps
 * - View detailed KYC information
 */

// KycStatus is imported from @prisma/client
// enum KycStatus {
//   PENDING = 'PENDING',
//   IN_PROGRESS = 'IN_PROGRESS',
//   VERIFIED = 'VERIFIED',
//   REJECTED = 'REJECTED',
// }

export enum StepStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

@Injectable()
export class KycReviewService {
  private readonly logger = new Logger(KycReviewService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ============================================================================
  // STANDARD KYC - LISTING
  // ============================================================================

  /**
   * Get all pending standard KYC submissions (paginated)
   * Alias for getPendingKyc for consistency
   */
  async getPendingStandardKyc(page: number = 1, limit: number = 10) {
    return this.getPendingKyc(page, limit);
  }

  /**
   * Get all pending KYC submissions (paginated)
   */
  async getPendingKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where: {
          overallStatus: {
            in: [KycStatus.PENDING, KycStatus.IN_PROGRESS],
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
              firstName: true,
              lastName: true,
              createdAt: true,
            },
          },
        },
        orderBy: { submittedAt: 'asc' }, // Oldest first
        skip,
        take: limit,
      }),
      this.prisma.kycRecord.count({
        where: {
          overallStatus: {
            in: [KycStatus.PENDING, KycStatus.IN_PROGRESS],
          },
        },
      }),
    ]);

    return {
      data: records.map((record) => this.formatKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get all approved standard KYC submissions
   * Alias for getApprovedKyc for consistency
   */
  async getApprovedStandardKyc(page: number = 1, limit: number = 10) {
    return this.getApprovedKyc(page, limit);
  }

  /**
   * Get all approved KYC submissions
   */
  async getApprovedKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where: { overallStatus: KycStatus.VERIFIED },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              kycTier: true,
              kycVerifiedAt: true,
            },
          },
        },
        orderBy: { reviewedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.VERIFIED },
      }),
    ]);

    return {
      data: records.map((record) => this.formatKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get all rejected standard KYC submissions
   * Alias for getFailedKyc for consistency
   */
  async getRejectedStandardKyc(page: number = 1, limit: number = 10) {
    return this.getFailedKyc(page, limit);
  }

  /**
   * Get all rejected KYC submissions
   */
  async getFailedKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where: { overallStatus: KycStatus.REJECTED },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { reviewedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.REJECTED },
      }),
    ]);

    return {
      data: records.map((record) => this.formatKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get standard KYC statistics
   * Alias for getKycStats for consistency
   */
  async getStandardKycStats() {
    return this.getKycStats();
  }

  /**
   * Get KYC statistics
   */
  async getKycStats() {
    const [pending, inProgress, approved, rejected, total] = await Promise.all([
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.PENDING },
      }),
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.IN_PROGRESS },
      }),
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.VERIFIED },
      }),
      this.prisma.kycRecord.count({
        where: { overallStatus: KycStatus.REJECTED },
      }),
      this.prisma.kycRecord.count(),
    ]);

    return {
      pending,
      inProgress,
      approved,
      rejected,
      total,
      approvalRate:
        total > 0 ? ((approved / total) * 100).toFixed(2) + '%' : '0%',
    };
  }

  // ============================================================================
  // STANDARD KYC - DETAILED VIEW
  // ============================================================================

  /**
   * Get detailed standard KYC information for admin review
   * Alias for getKycDetailsForAdmin for consistency
   */
  async getStandardKycDetails(kycRecordId: string) {
    return this.getKycDetailsForAdmin(kycRecordId);
  }

  async getKycDetailsByIdAny(kycRecordId: string) {
    const standard = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (standard) {
      const details = await this.getKycDetailsForAdmin(kycRecordId);
      return { type: 'INDIVIDUAL', ...details };
    }

    const business = await this.prisma.businessKycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (business) {
      const details = await this.getBusinessKycDetails(kycRecordId);
      return { type: 'BUSINESS', ...details };
    }

    throw new NotFoundException('KYC record not found');
  }

  /**
   * Get detailed KYC information for admin review
   */
  async getKycDetailsForAdmin(kycRecordId: string) {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
            kycStatus: true,
            kycTier: true,
            kycVerifiedAt: true,
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('KYC record not found');
    }

    return {
      id: record.id,
      userId: record.userId,
      overallStatus: record.overallStatus,
      overallProgress: record.overallProgress,

      // Personal Information
      personalInfo: {
        firstName: record.firstName,
        lastName: record.lastName,
        middleName: record.middleName,
        dateOfBirth: record.dateOfBirth,
        nationality: record.nationality,
      },

      // Address Information
      addressInfo: {
        address: record.address,
        city: record.city,
        country: record.country,
      },

      // Identity Document
      identityDocument: {
        idType: record.idType,
        idNumber: record.idNumber,
        idExpiryDate: record.idExpiryDate,
        documentFrontUrl: record.documentFrontUrl,
        documentBackUrl: record.documentBackUrl,
      },

      // Supporting Documents
      supportingDocuments: {
        selfieUrl: record.selfieUrl,
        proofOfAddressUrl: record.proofOfAddressUrl,
      },

      // Verification Steps
      verificationSteps: {
        documentValidation: {
          status: record.documentValidationStatus,
          completedAt: record.documentValidationCompletedAt,
        },
        faceMatch: {
          status: record.faceMatchStatus,
          completedAt: record.faceMatchCompletedAt,
        },
        sanctionsScreening: {
          status: record.sanctionsScreeningStatus,
          completedAt: record.sanctionsScreeningCompletedAt,
        },
        addressValidation: {
          status: record.addressValidationStatus,
          completedAt: record.addressValidationCompletedAt,
        },
        riskScoring: {
          status: record.riskScoringStatus,
          riskScore: record.riskScore,
          completedAt: record.riskScoringCompletedAt,
        },
        approvalAudit: {
          status: record.approvalAuditStatus,
          completedAt: record.approvalAuditCompletedAt,
        },
      },

      // Review Information
      reviewInfo: {
        submittedAt: record.submittedAt,
        reviewedAt: record.reviewedAt,
        reviewedBy: record.reviewedBy,
        rejectionReason: record.rejectionReason,
      },
    };
  }

  /**
   * Get pending verification steps for a KYC record
   */
  async getPendingSteps(kycRecordId: string) {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!record) {
      throw new NotFoundException('KYC record not found');
    }

    const steps = [
      {
        name: 'documentValidation',
        label: 'Document Validation',
        status: record.documentValidationStatus,
      },
      {
        name: 'faceMatch',
        label: 'Face Match & Liveness',
        status: record.faceMatchStatus,
      },
      {
        name: 'sanctionsScreening',
        label: 'Sanctions Screening',
        status: record.sanctionsScreeningStatus,
      },
      {
        name: 'addressValidation',
        label: 'Address Validation',
        status: record.addressValidationStatus,
      },
      {
        name: 'riskScoring',
        label: 'Risk Assessment',
        status: record.riskScoringStatus,
      },
      {
        name: 'approvalAudit',
        label: 'Final Approval Audit',
        status: record.approvalAuditStatus,
      },
    ];

    return {
      pendingSteps: steps.filter(
        (s) =>
          s.status === VerificationStepStatus.PENDING ||
          s.status === VerificationStepStatus.IN_PROGRESS,
      ),
      completedSteps: steps.filter(
        (s) => s.status === VerificationStepStatus.COMPLETED,
      ),
      failedSteps: steps.filter(
        (s) => s.status === VerificationStepStatus.FAILED,
      ),
      allSteps: steps,
    };
  }

  // ============================================================================
  // STANDARD KYC - APPROVAL/REJECTION
  // ============================================================================

  /**
   * Approve standard KYC
   */
  async approveKyc(
    kycRecordId: string,
    staffId: string,
    tier: string = 'TIER_1',
    request: Request,
  ) {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
      include: { user: true },
    });

    if (!record) {
      throw new NotFoundException('KYC record not found');
    }

    if (record.overallStatus === KycStatus.VERIFIED) {
      throw new BadRequestException('KYC already verified');
    }

    if (record.overallStatus === KycStatus.REJECTED) {
      throw new BadRequestException('Cannot approve a rejected KYC');
    }

    // Allow approving both PENDING and IN_PROGRESS records
    // This provides a smoother workflow for admins - they can approve directly from PENDING
    if (
      record.overallStatus !== KycStatus.PENDING &&
      record.overallStatus !== KycStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        'Can only approve KYC with PENDING or IN_PROGRESS status',
      );
    }

    // Validate tier value - must be a valid KycTier enum value
    const validTiers: KycTier[] = [
      'TIER_1',
      'TIER_2',
      'TIER_3',
      'TIER_4',
      'TIER_5',
      'TIER_6',
      'TIER_7',
      'TIER_8',
      'TIER_9',
      'TIER_10',
    ];

    const normalizedTier = tier.toUpperCase().trim();
    if (!validTiers.includes(normalizedTier as KycTier)) {
      throw new BadRequestException(
        `Invalid tier value: "${tier}". Must be one of: ${validTiers.join(', ')}`,
      );
    }

    const validatedTier = normalizedTier as KycTier;

    // Ensure the KycTierLimit record exists for this tier BEFORE the transaction
    // This is required for the foreign key constraint
    await this.prisma.kycTierLimit.upsert({
      where: { tier: validatedTier },
      create: {
        tier: validatedTier,
        singleMint: 0,
        dailyMint: 0,
        monthlyMint: 0,
        singleRedemption: 0,
        dailyRedemption: 0,
        monthlyRedemption: 0,
        minimumDeposit: 0,
        isActive: true,
      },
      update: {}, // Don't update if it exists
    });

    // Update via transaction
    await this.prisma.$transaction(async (tx) => {
      await tx.kycRecord.update({
        where: { id: kycRecordId },
        data: {
          overallStatus: KycStatus.VERIFIED,
          overallProgress: 100, // Set to 100% when approved
          reviewedAt: new Date(),
          reviewedBy: staffId,
          // Mark all steps completed
          documentValidationStatus: StepStatus.COMPLETED,
          faceMatchStatus: StepStatus.COMPLETED,
          sanctionsScreeningStatus: StepStatus.COMPLETED,
          addressValidationStatus: StepStatus.COMPLETED,
          riskScoringStatus: StepStatus.COMPLETED,
          approvalAuditStatus: StepStatus.COMPLETED,
        },
      });

      await tx.user.update({
        where: { id: record.userId },
        data: {
          kycStatus: KycStatus.VERIFIED,
          kycTier: validatedTier,
          kycVerifiedAt: new Date(),
          kycExpiresAt: new Date(
            new Date().setFullYear(new Date().getFullYear() + 1),
          ),
        },
      });
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.KYC_APPROVED,
      description: `Approved KYC for user ${record.user.email} (${record.user.firstName} ${record.user.lastName}) - Tier: ${tier}`,
      resource: AuditResource.KYC,
      resourceId: kycRecordId,
      metadata: {
        userId: record.userId,
        userEmail: record.user.email,
        tier,
        nationality: record.nationality,
        idType: record.idType,
      },
      ipAddress: request.ip || '',
      userAgent: request.headers['user-agent'],
      status: AuditStatus.SUCCESS,
    });

    // Emit approval event
    this.eventEmitter.emit(
      KycEventType.APPROVED,
      new KycApprovedEvent(
        record.userId,
        kycRecordId,
        KycType.STANDARD,
        staffId,
        tier,
      ),
    );

    this.logger.log(
      `KYC ${kycRecordId} approved by staff ${staffId} - User: ${record.user.email}`,
    );

    return {
      message: 'KYC approved successfully',
      kycRecordId,
      userId: record.userId,
      tier,
    };
  }

  /**
   * Reject standard KYC with reason
   */
  async rejectKyc(
    kycRecordId: string,
    staffId: string,
    reason: string,
    request: Request,
  ) {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
      include: { user: true },
    });

    if (!record) {
      throw new NotFoundException('KYC record not found');
    }

    if (record.overallStatus === KycStatus.VERIFIED) {
      throw new BadRequestException('Cannot reject verified KYC');
    }

    if (record.overallStatus === KycStatus.REJECTED) {
      throw new BadRequestException('KYC already rejected');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.kycRecord.update({
        where: { id: kycRecordId },
        data: {
          overallStatus: KycStatus.REJECTED,
          rejectionReason: reason,
          reviewedAt: new Date(),
          reviewedBy: staffId,
        },
      });

      await tx.user.update({
        where: { id: record.userId },
        data: {
          kycStatus: KycStatus.REJECTED,
        },
      });
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.KYC_REJECTED,
      description: `Rejected KYC for user ${record.user.email} - Reason: ${reason}`,
      resource: AuditResource.KYC,
      resourceId: kycRecordId,
      metadata: {
        userId: record.userId,
        userEmail: record.user.email,
        reason,
        nationality: record.nationality,
        idType: record.idType,
      },
      ipAddress: request.ip || '',
      userAgent: request.headers['user-agent'],
      status: AuditStatus.SUCCESS,
    });

    // Emit rejection event
    this.eventEmitter.emit(
      KycEventType.REJECTED,
      new KycRejectedEvent(
        record.userId,
        kycRecordId,
        KycType.STANDARD,
        staffId,
        reason,
      ),
    );

    this.logger.log(
      `KYC ${kycRecordId} rejected by staff ${staffId} - Reason: ${reason}`,
    );

    return {
      message: 'KYC rejected',
      kycRecordId,
      reason,
    };
  }

  // ============================================================================
  // STANDARD KYC - STEP MANAGEMENT
  // ============================================================================

  /**
   * Update verification step status
   */
  async updateVerificationStep(
    kycRecordId: string,
    step: string,
    status: StepStatus,
    staffId: string,
    notes?: string,
    request?: Request,
  ) {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!record) {
      throw new NotFoundException('KYC record not found');
    }

    const statusField = `${step}Status`;
    const completedField = `${step}CompletedAt`;

    const updateData: Prisma.KycRecordUpdateInput = {
      [statusField]: status,
    };

    if (status === StepStatus.COMPLETED) {
      updateData[completedField] = new Date();
    } else if (status === StepStatus.FAILED) {
      updateData[completedField] = null;
    }

    await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: updateData,
    });

    // Recalculate progress
    const progress = await this.recalculateProgress(kycRecordId);

    // Audit log
    if (request) {
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.KYC_UPDATED,
        description: `Updated KYC step ${step} to ${status}${notes ? ` - Notes: ${notes}` : ''}`,
        resource: AuditResource.KYC,
        resourceId: kycRecordId,
        metadata: {
          step,
          status,
          notes,
          progress,
        },
        ipAddress: request?.ip || '',
        userAgent: request.headers['user-agent'],
        status: AuditStatus.SUCCESS,
      });
    }

    return {
      message: `Step ${step} updated to ${status}`,
      progress,
    };
  }

  // ============================================================================
  // BUSINESS KYC - SIMILAR METHODS
  // ============================================================================

  /**
   * Get pending business KYC submissions
   */
  async getPendingBusinessKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.businessKycRecord.findMany({
        where: {
          overallStatus: {
            in: [KycStatus.PENDING, KycStatus.IN_PROGRESS],
          },
        },
        include: {
          businessProfile: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  phone: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { submittedAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.businessKycRecord.count({
        where: {
          overallStatus: {
            in: [KycStatus.PENDING, KycStatus.IN_PROGRESS],
          },
        },
      }),
    ]);

    return {
      data: records.map((record) => this.formatBusinessKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get business KYC statistics
   */
  async getBusinessKycStats() {
    const [pending, inProgress, approved, rejected, total] = await Promise.all([
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.PENDING },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.IN_PROGRESS },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.VERIFIED },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.REJECTED },
      }),
      this.prisma.businessKycRecord.count(),
    ]);

    return {
      pending,
      inProgress,
      approved,
      rejected,
      total,
      approvalRate:
        total > 0 ? ((approved / total) * 100).toFixed(2) + '%' : '0%',
    };
  }

  /**
   * Get risk rating distribution across all verified KYC records
   */
  async getRiskRatingDistribution() {
    const [standardRecords, businessRecords] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where: { overallStatus: KycStatus.VERIFIED },
        select: { riskScore: true },
      }),
      this.prisma.businessKycRecord.findMany({
        where: { overallStatus: KycStatus.VERIFIED },
        select: { riskScore: true },
      }),
    ]);

    const allRiskScores = [
      ...standardRecords.map((r) => r.riskScore),
      ...businessRecords.map((r) => r.riskScore),
    ].filter((score): score is string => score !== null && score !== undefined);

    // Normalize risk scores to standard categories
    const normalizeRiskScore = (score: string | null): string => {
      if (!score) return 'low';
      const normalized = score.toLowerCase().trim();
      if (normalized.includes('low')) return 'low';
      if (normalized.includes('medium')) return 'medium';
      if (normalized.includes('high')) return 'high';
      if (normalized.includes('prohibited') || normalized.includes('very_high'))
        return 'prohibited';
      return 'low'; // Default to low if unknown
    };

    const distribution = {
      low: 0,
      medium: 0,
      high: 0,
      prohibited: 0,
    };

    allRiskScores.forEach((score) => {
      const category = normalizeRiskScore(score);
      distribution[category as keyof typeof distribution]++;
    });

    return distribution;
  }

  /**
   * Get processing time metrics for KYC verification
   */
  async getProcessingTimeMetrics() {
    const [standardRecords, businessRecords] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where: {
          overallStatus: KycStatus.VERIFIED,
        },
        select: {
          submittedAt: true,
          reviewedAt: true,
        },
      }),
      this.prisma.businessKycRecord.findMany({
        where: {
          overallStatus: KycStatus.VERIFIED,
        },
        select: {
          submittedAt: true,
          reviewedAt: true,
        },
      }),
    ]);

    const calculateProcessingDays = (
      submittedAt: Date,
      reviewedAt: Date,
    ): number => {
      const diff = reviewedAt.getTime() - submittedAt.getTime();
      return Math.floor(diff / (1000 * 60 * 60 * 24));
    };

    const calculateMetrics = (
      records: Array<{ submittedAt: Date | null; reviewedAt: Date | null }>,
    ) => {
      // Filter out records with null values and calculate processing days
      const processingDays = records
        .filter((r) => r.submittedAt !== null && r.reviewedAt !== null)
        .map((r) => calculateProcessingDays(r.submittedAt!, r.reviewedAt!))
        .filter((days) => days >= 0)
        .sort((a, b) => a - b);

      if (processingDays.length === 0) {
        return {
          average: 0,
          median: 0,
          fastest: 0,
          slowest: 0,
        };
      }

      const sum = processingDays.reduce((acc, days) => acc + days, 0);
      const average = Math.round(sum / processingDays.length);
      const median =
        processingDays.length % 2 === 0
          ? Math.round(
              (processingDays[processingDays.length / 2 - 1] +
                processingDays[processingDays.length / 2]) /
                2,
            )
          : processingDays[Math.floor(processingDays.length / 2)];
      const fastest = processingDays[0];
      const slowest = processingDays[processingDays.length - 1];

      return { average, median, fastest, slowest };
    };

    const individualMetrics = calculateMetrics(standardRecords);
    const businessMetrics = calculateMetrics(businessRecords);

    const allRecords = [...standardRecords, ...businessRecords];
    const overallMetrics = calculateMetrics(allRecords);

    return {
      overallAverage: overallMetrics.average,
      individual: individualMetrics,
      business: businessMetrics,
    };
  }

  /**
   * Get approved business KYC submissions
   */
  async getApprovedBusinessKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.businessKycRecord.findMany({
        where: { overallStatus: KycStatus.VERIFIED },
        include: {
          businessProfile: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  phone: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { reviewedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.VERIFIED },
      }),
    ]);

    return {
      data: records.map((record) => this.formatBusinessKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get rejected business KYC submissions
   */
  async getRejectedBusinessKyc(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.businessKycRecord.findMany({
        where: { overallStatus: KycStatus.REJECTED },
        include: {
          businessProfile: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  phone: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { reviewedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: KycStatus.REJECTED },
      }),
    ]);

    return {
      data: records.map((record) => this.formatBusinessKycRecord(record)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get detailed business KYC information for admin review
   */
  async getBusinessKycDetails(businessKycId: string) {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycId },
      include: {
        businessProfile: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                createdAt: true,
                kycStatus: true,
                kycTier: true,
                kycVerifiedAt: true,
              },
            },
          },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Business KYC record not found');
    }

    return {
      id: record.id,
      businessProfileId: record.businessProfileId,
      user: record.businessProfile.user,
      overallStatus: record.overallStatus,
      overallProgress: record.overallProgress,
      legalEntityName: record.legalEntityName,
      businessType: record.businessType,
      businessRegistrationNumber: record.businessRegistrationNumber,
      taxIdentificationNumber: record.taxIdentificationNumber,
      registeredAddress: record.registeredAddress,
      operationalAddress: record.operationalAddress,
      contactEmail: record.contactEmail,
      contactPhoneNumber: record.contactPhoneNumber,
      sourceOfFunds: record.sourceOfFunds,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      representative: {
        name: record.representativeName,
        position: record.representativePosition,
        idType: record.representativeIdType,
        idNumber: record.representativeIdNumber,
      },
      documents: {
        certificateOfIncorporationUrl: record.certificateOfIncorporationUrl,
        taxCertificateUrl: record.taxCertificateUrl,
        articlesOfAssociationUrl: record.articlesOfAssociationUrl,
        tradingLicenseUrl: record.tradingLicenseUrl,
        sectorLicenseUrl: record.sectorLicenseUrl,
        proofOfBusinessAddressUrl: record.proofOfBusinessAddressUrl,
        utilityBillUrl: record.utilityBillUrl,
        bankStatementUrl: record.bankStatementUrl,
        boardResolutionUrl: record.boardResolutionUrl,
        representativeIdFrontUrl: record.representativeIdFrontUrl,
        representativeIdBackUrl: record.representativeIdBackUrl,
        representativeProofOfAuthorityUrl:
          record.representativeProofOfAuthorityUrl,
      },
      verificationSteps: {
        businessRegistration: {
          status: record.businessRegistrationStatus,
          completedAt: record.businessRegistrationCompletedAt,
        },
        companyDocuments: {
          status: record.companyDocumentsStatus,
          completedAt: record.companyDocumentsCompletedAt,
        },
        directorsKyc: {
          status: record.directorsKycStatus,
          completedAt: record.directorsKycCompletedAt,
        },
        uboVerification: {
          status: record.uboVerificationStatus,
          completedAt: record.uboVerificationCompletedAt,
        },
        businessAddress: {
          status: record.businessAddressStatus,
          completedAt: record.businessAddressCompletedAt,
        },
        sanctionsScreening: {
          status: record.sanctionsScreeningStatus,
          completedAt: record.sanctionsScreeningCompletedAt,
        },
        businessActivity: {
          status: record.businessActivityStatus,
          completedAt: record.businessActivityCompletedAt,
        },
        riskAssessment: {
          status: record.riskAssessmentStatus,
          completedAt: record.riskAssessmentCompletedAt,
          riskScore: record.riskScore,
        },
      },
    };
  }

  /**
   * Update business verification step status
   */
  async updateBusinessVerificationStep(
    businessKycId: string,
    step: string,
    status: StepStatus,
    staffId: string,
    notes?: string,
    request?: Request,
  ) {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycId },
    });

    if (!record) {
      throw new NotFoundException('Business KYC record not found');
    }

    const statusField = `${step}Status`;
    const completedField = `${step}CompletedAt`;

    // Build update data with proper typing for dynamic fields
    const updateData: Record<string, unknown> = {
      [statusField]: status,
    };

    if (status === StepStatus.COMPLETED) {
      updateData[completedField] = new Date();
    } else if (status === StepStatus.FAILED) {
      updateData[completedField] = null;
    }

    await this.prisma.businessKycRecord.update({
      where: { id: businessKycId },
      data: updateData as Prisma.BusinessKycRecordUpdateInput,
    });

    // Recalculate progress to keep overallProgress in sync.
    const progress = await this.recalculateBusinessProgress(businessKycId);

    // Audit log
    if (request) {
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.KYC_UPDATED,
        description: `Updated business KYC step ${step} to ${status}${notes ? ` - Notes: ${notes}` : ''}`,
        resource: AuditResource.KYC,
        resourceId: businessKycId,
        metadata: {
          step,
          status,
          notes,
          progress,
        },
        ipAddress: request?.ip || '',
        userAgent: request.headers['user-agent'],
        status: AuditStatus.SUCCESS,
      });
    }

    return {
      message: `Business KYC step ${step} updated to ${status}`,
      progress,
    };
  }

  /**
   * Approve business KYC
   */
  async approveBusinessKyc(
    businessKycId: string,
    staffId: string,
    tier: string = 'TIER_2',
    request: Request,
  ) {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycId },
      include: {
        businessProfile: {
          include: { user: true },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Business KYC record not found');
    }

    if (record.overallStatus === KycStatus.VERIFIED) {
      throw new BadRequestException('Business KYC already verified');
    }

    if (record.overallStatus === KycStatus.REJECTED) {
      throw new BadRequestException('Cannot approve a rejected business KYC');
    }

    // Allow approving both PENDING and IN_PROGRESS records
    // This provides a smoother workflow for admins - they can approve directly from PENDING
    if (
      record.overallStatus !== KycStatus.PENDING &&
      record.overallStatus !== KycStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        'Can only approve business KYC with PENDING or IN_PROGRESS status',
      );
    }

    // Validate tier value - must be a valid KycTier enum value
    const validTiers: KycTier[] = [
      'TIER_1',
      'TIER_2',
      'TIER_3',
      'TIER_4',
      'TIER_5',
      'TIER_6',
      'TIER_7',
      'TIER_8',
      'TIER_9',
      'TIER_10',
    ];

    const normalizedTier = tier.toUpperCase().trim();
    if (!validTiers.includes(normalizedTier as KycTier)) {
      throw new BadRequestException(
        `Invalid tier value: "${tier}". Must be one of: ${validTiers.join(', ')}`,
      );
    }

    const validatedTier = normalizedTier as KycTier;

    // Ensure the KycTierLimit record exists for this tier BEFORE the transaction
    // This is required for the foreign key constraint
    await this.prisma.kycTierLimit.upsert({
      where: { tier: validatedTier },
      create: {
        tier: validatedTier,
        singleMint: 0,
        dailyMint: 0,
        monthlyMint: 0,
        singleRedemption: 0,
        dailyRedemption: 0,
        monthlyRedemption: 0,
        minimumDeposit: 0,
        isActive: true,
      },
      update: {}, // Don't update if it exists
    });

    const userId = record.businessProfile.userId;
    const now = new Date();
    const expiryDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Update via transaction
    await this.prisma.$transaction(async (tx) => {
      await tx.businessKycRecord.update({
        where: { id: businessKycId },
        data: {
          overallStatus: KycStatus.VERIFIED,
          overallProgress: 8, // All 8 business steps completed
          reviewedAt: now,
          reviewedBy: staffId,
        },
      });

      await tx.businessProfile.update({
        where: { id: record.businessProfileId },
        data: {
          kycStatus: KycStatus.VERIFIED,
          kycTier: validatedTier,
          kycVerifiedAt: now,
          kycExpiresAt: expiryDate,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          kycStatus: KycStatus.VERIFIED,
          kycTier: validatedTier,
          kycVerifiedAt: now,
          kycExpiresAt: expiryDate,
        },
      });
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.KYC_APPROVED,
      description: `Approved business KYC for user ${record.businessProfile.user.email} - Tier: ${tier}`,
      resource: AuditResource.KYC,
      resourceId: businessKycId,
      metadata: {
        userId,
        userEmail: record.businessProfile.user.email,
        tier,
        businessProfileId: record.businessProfileId,
        legalEntityName: record.legalEntityName,
      },
      ipAddress: request.ip || '',
      userAgent: request?.headers['user-agent'] || '',
      status: AuditStatus.SUCCESS,
    });

    // Emit business approval event
    this.eventEmitter.emit(
      KycEventType.BUSINESS_APPROVED,
      new KycApprovedEvent(
        userId,
        businessKycId,
        KycType.BUSINESS,
        staffId,
        tier,
      ),
    );

    this.logger.log(
      `Business KYC ${businessKycId} approved by staff ${staffId} - User: ${record.businessProfile.user.email}`,
    );

    return {
      message: 'Business KYC approved successfully',
      businessKycId,
      userId,
      tier,
    };
  }

  /**
   * Reject business KYC with reason
   */
  async rejectBusinessKyc(
    businessKycId: string,
    staffId: string,
    reason: string,
    request: Request,
  ) {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycId },
      include: {
        businessProfile: {
          include: { user: true },
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Business KYC record not found');
    }

    if (record.overallStatus === KycStatus.VERIFIED) {
      throw new BadRequestException('Cannot reject verified business KYC');
    }

    if (record.overallStatus === KycStatus.REJECTED) {
      throw new BadRequestException('Business KYC already rejected');
    }

    const userId = record.businessProfile.userId;

    await this.prisma.$transaction(async (tx) => {
      await tx.businessKycRecord.update({
        where: { id: businessKycId },
        data: {
          overallStatus: KycStatus.REJECTED,
          rejectionReason: reason,
          reviewedAt: new Date(),
          reviewedBy: staffId,
        },
      });

      await tx.businessProfile.update({
        where: { id: record.businessProfileId },
        data: {
          kycStatus: KycStatus.REJECTED,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          kycStatus: KycStatus.REJECTED,
        },
      });
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId,
      action: AuditAction.KYC_REJECTED,
      description: `Rejected business KYC for user ${record.businessProfile.user.email} - Reason: ${reason}`,
      resource: AuditResource.KYC,
      resourceId: businessKycId,
      metadata: {
        userId,
        userEmail: record.businessProfile.user.email,
        reason,
        businessProfileId: record.businessProfileId,
        legalEntityName: record.legalEntityName,
      },
      ipAddress: request.ip || '',
      userAgent: request.headers['user-agent'],
      status: AuditStatus.SUCCESS,
    });

    // Emit business rejection event
    this.eventEmitter.emit(
      KycEventType.BUSINESS_REJECTED,
      new KycRejectedEvent(
        userId,
        businessKycId,
        KycType.BUSINESS,
        staffId,
        reason,
      ),
    );

    this.logger.log(
      `Business KYC ${businessKycId} rejected by staff ${staffId} - Reason: ${reason}`,
    );

    return {
      message: 'Business KYC rejected',
      businessKycId,
      reason,
    };
  }

  // ============================================================================
  // HELPERS
  // ============================================================================

  private formatKycRecord(record: any) {
    const user = record.user || {};
    return {
      id: record.id,
      userId: record.userId,
      type: 'INDIVIDUAL',
      name:
        user.firstName && user.lastName
          ? `${user.firstName} ${user.lastName}`.trim()
          : user.email || 'Unknown',
      email: user.email || '',
      phone: user.phone || null,
      status: record.overallStatus,
      progress: record.overallProgress || 0,
      submittedAt:
        record.submittedAt?.toISOString() || new Date().toISOString(),
      reviewedAt: record.reviewedAt?.toISOString() || null,
      reviewedBy: record.reviewedBy || null,
      rejectionReason: record.rejectionReason || null,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      idType: record.idType || null,
      idNumber: null, // Not available in KYC record
      riskRating: null, // Not available in standard KYC record
      riskScore: null, // Not available in standard KYC record
    };
  }

  private formatBusinessKycRecord(record: any) {
    const businessProfile = record.businessProfile || {};
    const user = businessProfile.user || {};
    return {
      id: record.id,
      userId: user.id || businessProfile.userId || '',
      type: 'BUSINESS',
      name:
        record.legalEntityName ||
        businessProfile.businessName ||
        businessProfile.legalName ||
        'Unknown Business',
      email: user.email || '',
      phone: user.phone || businessProfile.businessPhone || null,
      status: record.overallStatus,
      progress: record.overallProgress || 0,
      submittedAt:
        record.submittedAt?.toISOString() || new Date().toISOString(),
      reviewedAt: record.reviewedAt?.toISOString() || null,
      reviewedBy: record.reviewedBy || null,
      rejectionReason: record.rejectionReason || null,
      businessName:
        record.legalEntityName ||
        businessProfile.businessName ||
        businessProfile.legalName ||
        null,
      businessRegistrationNumber: businessProfile.registrationNumber || null,
      businessType: record.businessType || businessProfile.businessType || null,
      riskRating: null, // Not available in business KYC record
      riskScore: null, // Not available in business KYC record
    };
  }

  private async recalculateProgress(kycRecordId: string): Promise<number> {
    const record = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!record) return 0;

    const completed = [
      record.documentValidationStatus,
      record.faceMatchStatus,
      record.sanctionsScreeningStatus,
      record.addressValidationStatus,
      record.riskScoringStatus,
      record.approvalAuditStatus,
    ].filter((s) => s === VerificationStepStatus.COMPLETED).length;

    await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: { overallProgress: completed },
    });

    return completed;
  }

  private async recalculateBusinessProgress(
    businessKycId: string,
  ): Promise<number> {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycId },
    });

    if (!record) return 0;

    const completed = [
      record.businessRegistrationStatus,
      record.companyDocumentsStatus,
      record.directorsKycStatus,
      record.uboVerificationStatus,
      record.businessAddressStatus,
      record.sanctionsScreeningStatus,
      record.businessActivityStatus,
      record.riskAssessmentStatus,
    ].filter((status) => status === VerificationStepStatus.COMPLETED).length;

    await this.prisma.businessKycRecord.update({
      where: { id: businessKycId },
      data: { overallProgress: completed },
    });

    return completed;
  }
}
