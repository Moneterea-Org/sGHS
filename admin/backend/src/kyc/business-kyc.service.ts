import {
  Injectable,
  NotFoundException,
  // BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BusinessKycService {
  constructor(private prisma: PrismaService) {}

  async getBusinessKycStats() {
    const [
      totalSubmissions,
      pending,
      inProgress,
      verified,
      rejected,
      recentSubmissions,
      avgProcessingTime,
      riskDistribution,
    ] = await Promise.all([
      // Total submissions
      this.prisma.businessKycRecord.count(),

      // Pending
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'PENDING' },
      }),

      // In Progress
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'IN_PROGRESS' },
      }),

      // Verified
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'VERIFIED' },
      }),

      // Rejected
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'REJECTED' },
      }),

      // Recent submissions (last 30 days)
      this.prisma.businessKycRecord.count({
        where: {
          submittedAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),

      // Average processing time (in hours)
      this.calculateBusinessAvgProcessingTime(),

      // Risk score distribution
      this.getBusinessRiskDistribution(),
    ]);

    // Calculate approval rate
    const totalProcessed = verified + rejected;
    const approvalRate =
      totalProcessed > 0 ? ((verified / totalProcessed) * 100).toFixed(2) : '0';

    return {
      overview: {
        totalSubmissions,
        pending,
        inProgress,
        verified,
        rejected,
        recentSubmissions,
        approvalRate: `${approvalRate}%`,
      },
      processing: {
        avgProcessingTimeHours: avgProcessingTime,
        pendingReview: pending + inProgress,
      },
      riskAnalysis: riskDistribution,
      byStatus: {
        pending: {
          count: pending,
          percentage:
            totalSubmissions > 0
              ? ((pending / totalSubmissions) * 100).toFixed(2)
              : '0',
        },
        inProgress: {
          count: inProgress,
          percentage:
            totalSubmissions > 0
              ? ((inProgress / totalSubmissions) * 100).toFixed(2)
              : '0',
        },
        verified: {
          count: verified,
          percentage:
            totalSubmissions > 0
              ? ((verified / totalSubmissions) * 100).toFixed(2)
              : '0',
        },
        rejected: {
          count: rejected,
          percentage:
            totalSubmissions > 0
              ? ((rejected / totalSubmissions) * 100).toFixed(2)
              : '0',
        },
      },
    };
  }

  // Helper method for business KYC average processing time
  private async calculateBusinessAvgProcessingTime(): Promise<number> {
    const completedRecords = await this.prisma.businessKycRecord.findMany({
      where: {
        overallStatus: { in: ['VERIFIED', 'REJECTED'] },
        reviewedAt: { not: null },
      },
      select: {
        submittedAt: true,
        reviewedAt: true,
      },
    });

    if (completedRecords.length === 0) return 0;

    const totalTime = completedRecords.reduce((sum, record) => {
      const timeDiff =
        record.reviewedAt!.getTime() - record.submittedAt.getTime();
      return sum + timeDiff;
    }, 0);

    // Convert to hours and round to 2 decimal places
    const avgTimeMs = totalTime / completedRecords.length;
    return Math.round((avgTimeMs / (1000 * 60 * 60)) * 100) / 100;
  }

  // Helper method for business risk distribution
  private async getBusinessRiskDistribution() {
    const [low, medium, high, veryHigh, unscored] = await Promise.all([
      this.prisma.businessKycRecord.count({
        where: { riskScore: 'low' },
      }),
      this.prisma.businessKycRecord.count({
        where: { riskScore: 'medium' },
      }),
      this.prisma.businessKycRecord.count({
        where: { riskScore: 'high' },
      }),
      this.prisma.businessKycRecord.count({
        where: { riskScore: 'very_high' },
      }),
      this.prisma.businessKycRecord.count({
        where: { riskScore: null },
      }),
    ]);

    const total = low + medium + high + veryHigh + unscored;

    return {
      low: {
        count: low,
        percentage: total > 0 ? ((low / total) * 100).toFixed(2) : '0',
      },
      medium: {
        count: medium,
        percentage: total > 0 ? ((medium / total) * 100).toFixed(2) : '0',
      },
      high: {
        count: high,
        percentage: total > 0 ? ((high / total) * 100).toFixed(2) : '0',
      },
      veryHigh: {
        count: veryHigh,
        percentage: total > 0 ? ((veryHigh / total) * 100).toFixed(2) : '0',
      },
      unscored: {
        count: unscored,
        percentage: total > 0 ? ((unscored / total) * 100).toFixed(2) : '0',
      },
    };
  }

  async getBusinessPendingSteps(businessKycRecordId: string) {
    const businessKycRecord = await this.prisma.businessKycRecord.findUnique({
      where: { id: businessKycRecordId.trim() },
      include: {
        businessProfile: {
          select: {
            businessName: true,
            numberOfDirectors: true,
            numberOfUBOs: true,
          },
        },
      },
    });

    if (!businessKycRecord) {
      throw new NotFoundException('Business KYC record not found');
    }

    const pendingSteps: Array<{
      step: string;
      status: 'PENDING' | 'IN_PROGRESS';
      name: string;
      description: string;
      verified?: boolean;
      currentRiskScore?: string | null;
    }> = [];

    // Step 1: Business Registration Verification
    if (
      businessKycRecord.businessRegistrationStatus === 'PENDING' ||
      businessKycRecord.businessRegistrationStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'businessRegistration',
        status: businessKycRecord.businessRegistrationStatus,
        name: 'Business Registration Verification',
        description:
          "Verify business registration with Ghana Registrar General's Department",
        verified: businessKycRecord.registrationVerified,
      });
    }

    // Step 2: Company Documents Verification
    if (
      businessKycRecord.companyDocumentsStatus === 'PENDING' ||
      businessKycRecord.companyDocumentsStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'companyDocuments',
        status: businessKycRecord.companyDocumentsStatus,
        name: 'Company Documents Verification',
        description:
          'Verify Certificate of Incorporation, Tax Certificate, Articles of Association, and other business documents',
        verified: businessKycRecord.documentsVerified,
      });
    }

    // Step 3: Directors KYC Verification
    if (
      businessKycRecord.directorsKycStatus === 'PENDING' ||
      businessKycRecord.directorsKycStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'directorsKyc',
        status: businessKycRecord.directorsKycStatus,
        name: 'Directors KYC Verification',
        description: `All ${businessKycRecord.businessProfile.numberOfDirectors} directors must complete individual KYC verification`,
        verified: businessKycRecord.directorKycComplete,
      });
    }

    // Step 4: Beneficial Owners (UBO) Verification
    if (
      businessKycRecord.uboVerificationStatus === 'PENDING' ||
      businessKycRecord.uboVerificationStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'uboVerification',
        status: businessKycRecord.uboVerificationStatus,
        name: 'Beneficial Owners Verification',
        description: `All ${businessKycRecord.businessProfile.numberOfUBOs} beneficial owners (>25% ownership) must complete KYC verification`,
        verified: businessKycRecord.uboKycComplete,
      });
    }

    // Step 5: Business Address Verification
    if (
      businessKycRecord.businessAddressStatus === 'PENDING' ||
      businessKycRecord.businessAddressStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'businessAddress',
        status: businessKycRecord.businessAddressStatus,
        name: 'Business Address Verification',
        description:
          'Verify business operating address with proof of address documents',
        verified: businessKycRecord.addressVerified,
      });
    }

    // Step 6: Sanctions & AML Screening
    if (
      businessKycRecord.sanctionsScreeningStatus === 'PENDING' ||
      businessKycRecord.sanctionsScreeningStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'sanctionsScreening',
        status: businessKycRecord.sanctionsScreeningStatus,
        name: 'Sanctions & AML Screening',
        description:
          'Screen business entity, all directors, and beneficial owners against global sanctions lists and PEP databases',
        verified: businessKycRecord.sanctionsClean,
      });
    }

    // Step 7: Business Activity Verification
    if (
      businessKycRecord.businessActivityStatus === 'PENDING' ||
      businessKycRecord.businessActivityStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'businessActivity',
        status: businessKycRecord.businessActivityStatus,
        name: 'Business Activity Verification',
        description:
          'Verify business operations, activities, and compliance with declared business purpose',
        verified: businessKycRecord.activityVerified,
      });
    }

    // Step 8: Risk Assessment & Final Approval
    if (
      businessKycRecord.riskAssessmentStatus === 'PENDING' ||
      businessKycRecord.riskAssessmentStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'riskAssessment',
        status: businessKycRecord.riskAssessmentStatus,
        name: 'Risk Assessment & Final Approval',
        description:
          'Assess overall business risk profile and make final approval decision',
        currentRiskScore: businessKycRecord.riskScore,
      });
    }

    return {
      businessKycRecordId,
      businessName: businessKycRecord.businessProfile.businessName,
      totalSteps: 8,
      completedSteps: businessKycRecord.overallProgress,
      pendingSteps,
    };
  }
}
