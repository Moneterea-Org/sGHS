import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { KycProviderInterface } from './providers/kyc-provider.interface';
import { ManualReviewKycDto } from './dto';
import { ExternalKycProvider } from './providers/external-kyc.provider';
import {
  BusinessKycRecord,
  KycRecord,
  KycStatus,
  KycTier,
  Prisma,
  VerificationStepStatus,
} from '@prisma/client';
import { LimitsService } from 'src/limits/limits.service';

@Injectable()
export class KycService {
  private kycProvider: KycProviderInterface;

  constructor(
    private readonly prisma: PrismaService,
    kycProvider: ExternalKycProvider,
    private readonly limitsService: LimitsService,
  ) {
    this.kycProvider = kycProvider;
  }

  private async updateKycStep(
    kycRecordId: string,
    step:
      | 'documentValidation'
      | 'faceMatch'
      | 'sanctionsScreening'
      | 'addressValidation'
      | 'riskScoring'
      | 'approvalAudit',
    status: VerificationStepStatus,
  ) {
    const stepMapping: Record<
      typeof step,
      {
        statusField: keyof Prisma.KycRecordUpdateInput;
        completedAtField: keyof Prisma.KycRecordUpdateInput;
      }
    > = {
      documentValidation: {
        statusField: 'documentValidationStatus',
        completedAtField: 'documentValidationCompletedAt',
      },
      faceMatch: {
        statusField: 'faceMatchStatus',
        completedAtField: 'faceMatchCompletedAt',
      },
      sanctionsScreening: {
        statusField: 'sanctionsScreeningStatus',
        completedAtField: 'sanctionsScreeningCompletedAt',
      },
      addressValidation: {
        statusField: 'addressValidationStatus',
        completedAtField: 'addressValidationCompletedAt',
      },
      riskScoring: {
        statusField: 'riskScoringStatus',
        completedAtField: 'riskScoringCompletedAt',
      },
      approvalAudit: {
        statusField: 'approvalAuditStatus',
        completedAtField: 'approvalAuditCompletedAt',
      },
    };

    const { statusField, completedAtField } = stepMapping[step];

    const updateData: Prisma.KycRecordUpdateInput = {
      [statusField]: status,
    };

    if (status === 'COMPLETED') {
      updateData[completedAtField] = new Date();
    }

    const updatedKyc = await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: updateData,
    });

    // Recalculate overall progress
    const progress = this.calculateProgress(updatedKyc);

    await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: {
        overallProgress: progress,
        overallStatus: progress > 0 ? 'IN_PROGRESS' : 'PENDING',
      },
    });
  }

  private calculateProgress(kycRecord: KycRecord): number {
    const steps = [
      kycRecord.documentValidationStatus,
      kycRecord.faceMatchStatus,
      kycRecord.sanctionsScreeningStatus,
      kycRecord.addressValidationStatus,
      kycRecord.riskScoringStatus,
      kycRecord.approvalAuditStatus,
    ];

    return steps.filter((status) => status === 'COMPLETED').length;
  }

  private async approveKycRecord(
    kycRecordId: string,
    userId: string,
    reviewedBy: string,
  ) {
    // Use transaction to ensure data consistency
    await this.prisma.$transaction([
      // Update KYC record
      this.prisma.kycRecord.update({
        where: { id: kycRecordId },
        data: {
          overallStatus: 'VERIFIED',
          overallProgress: 6,
          approvalAuditStatus: 'COMPLETED',
          approvalAuditCompletedAt: new Date(),
          reviewedAt: new Date(),
          reviewedBy,
        },
      }),

      // Update user status
      this.prisma.user.update({
        where: { id: userId },
        data: {
          kycStatus: KycStatus.VERIFIED as KycStatus,
          kycTier: KycTier.TIER_1,
          kycVerifiedAt: new Date(),
          kycExpiresAt: new Date(
            new Date().setFullYear(new Date().getFullYear() + 1),
          ),
        },
      }),
    ]);

    // Initialize transactions limits based on new KYC tier (outside transaction)
    // await this.limitsService.initializeLimits(userId, KycTier.TIER_1);
  }

  private async failKycProcess(kycRecordId: string, reason: string) {
    await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: {
        overallStatus: 'REJECTED',
        rejectionReason: reason,
        reviewedAt: new Date(),
        reviewedBy: 'auto_verified',
      },
    });
  }

  async approveAllKycStepsOnce(kycRecordId: string) {
    // Approve all steps sequentially
    const steps: Array<
      | 'documentValidation'
      | 'faceMatch'
      | 'sanctionsScreening'
      | 'addressValidation'
      | 'riskScoring'
      | 'approvalAudit'
    > = [
      'documentValidation',
      'faceMatch',
      'sanctionsScreening',
      'addressValidation',
      'riskScoring',
      'approvalAudit',
    ];

    for (const step of steps) {
      await this.updateKycStep(kycRecordId, step, 'COMPLETED');
    }
  }

  // Get detailed KYC information including all verification steps
  async getKycDetailsForAdmin(kycRecordId: string) {
    // Try fetching as individual KYC first
    const individualKyc = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            kycStatus: true,
            kycVerifiedAt: true,
            kycExpiresAt: true,
          },
        },
      },
    });

    if (individualKyc) {
      return {
        id: individualKyc.id,
        userId: individualKyc.userId,
        type: 'INDIVIDUAL',
        overallStatus: individualKyc.overallStatus,
        overallProgress: individualKyc.overallProgress,

        personalInfo: {
          firstName: individualKyc.firstName,
          lastName: individualKyc.lastName,
          middleName: individualKyc.middleName,
          dateOfBirth: individualKyc.dateOfBirth,
          nationality: individualKyc.nationality,
        },

        documentInfo: {
          idType: individualKyc.idType,
          idNumber: individualKyc.idNumber,
          idExpiryDate: individualKyc.idExpiryDate,
          documentFrontUrl: individualKyc.documentFrontUrl,
          documentBackUrl: individualKyc.documentBackUrl,
          selfieUrl: individualKyc.selfieUrl,
          proofOfAddressUrl: individualKyc.proofOfAddressUrl,
        },

        addressInfo: {
          address: individualKyc.address,
          city: individualKyc.city,
          country: individualKyc.country,
        },

        verificationSteps: {
          documentValidation: {
            status: individualKyc.documentValidationStatus,
            completedAt: individualKyc.documentValidationCompletedAt,
            description:
              'All uploaded IDs and documents must be verified for authenticity using a KYC/ID verification API or manual compliance review.',
          },
          faceMatch: {
            status: individualKyc.faceMatchStatus,
            completedAt: individualKyc.faceMatchCompletedAt,
            description:
              'AI-powered face-matching or liveness detection for selfie validation.',
          },
          sanctionsScreening: {
            status: individualKyc.sanctionsScreeningStatus,
            completedAt: individualKyc.sanctionsScreeningCompletedAt,
            description:
              'Users screened against global sanctions and politically exposed person lists.',
          },
          addressValidation: {
            status: individualKyc.addressValidationStatus,
            completedAt: individualKyc.addressValidationCompletedAt,
            description:
              'Automated or manual verification of address documents.',
          },
          riskScoring: {
            status: individualKyc.riskScoringStatus,
            completedAt: individualKyc.riskScoringCompletedAt,
            riskScore: individualKyc.riskScore,
            description:
              'Assign low, medium, or high risk score for each user based on KYC data and screening.',
          },
          approvalAudit: {
            status: individualKyc.approvalAuditStatus,
            completedAt: individualKyc.approvalAuditCompletedAt,
            description:
              'Compliance team approves verified accounts and maintains audit logs for regulators.',
          },
        },

        documents: {
          idDocuments: {
            front: individualKyc.documentFrontUrl,
            back: individualKyc.documentBackUrl,
          },
          selfie: individualKyc.selfieUrl,
          proofOfAddress: individualKyc.proofOfAddressUrl,
        },

        timestamps: {
          submittedAt: individualKyc.submittedAt,
          reviewedAt: individualKyc.reviewedAt,
          reviewedBy: individualKyc.reviewedBy,
        },

        rejection: individualKyc.rejectionReason
          ? { reason: individualKyc.rejectionReason }
          : null,

        user: individualKyc.user,
      };
    }

    // Try fetching as business KYC
    const businessKyc = await this.prisma.businessKycRecord.findUnique({
      where: { id: kycRecordId },
      include: {
        businessProfile: {
          select: {
            id: true,
            businessName: true,
            registrationNumber: true,
            tinNumber: true,
            businessType: true,
            kycStatus: true,
            kycVerifiedAt: true,
            userId: true,
          },
        },
      },
    });

    if (businessKyc) {
      return {
        id: businessKyc.id,
        userId: businessKyc.businessProfile.userId,
        type: 'BUSINESS',
        overallStatus: businessKyc.overallStatus,
        overallProgress: businessKyc.overallProgress,

        businessInformation: {
          legalEntityName: businessKyc.legalEntityName,
          businessRegistrationNumber: businessKyc.businessRegistrationNumber,
          businessType: businessKyc.businessType,
          taxIdentificationNumber: businessKyc.taxIdentificationNumber,
          registeredAddress: businessKyc.registeredAddress,
          operationalAddress: businessKyc.operationalAddress,
          contactEmail: businessKyc.contactEmail,
          contactPhoneNumber: businessKyc.contactPhoneNumber,
          sourceOfFunds: businessKyc.sourceOfFunds,
        },

        representative: {
          name: businessKyc.representativeName,
          position: businessKyc.representativePosition,
          idType: businessKyc.representativeIdType,
          idNumber: businessKyc.representativeIdNumber,
        },

        personnel: {
          directors: businessKyc.directorsData,
          shareholders: businessKyc.shareholdersData,
          authorizedSignatories: businessKyc.authorizedSignatoriesData,
          beneficialOwners: businessKyc.beneficialOwnersData,
        },

        verificationSteps: {
          businessRegistration: {
            status: businessKyc.businessRegistrationStatus,
            completedAt: businessKyc.businessRegistrationCompletedAt,
            verified: businessKyc.registrationVerified,
            description:
              'Verify business registration with Ghana Registrar General',
          },
          companyDocuments: {
            status: businessKyc.companyDocumentsStatus,
            completedAt: businessKyc.companyDocumentsCompletedAt,
            verified: businessKyc.documentsVerified,
            description:
              'Verify Certificate of Incorporation, Tax Certificate, and other documents',
          },
          directorsKyc: {
            status: businessKyc.directorsKycStatus,
            completedAt: businessKyc.directorsKycCompletedAt,
            verified: businessKyc.directorKycComplete,
            description: 'All directors must complete individual KYC',
          },
          uboVerification: {
            status: businessKyc.uboVerificationStatus,
            completedAt: businessKyc.uboVerificationCompletedAt,
            verified: businessKyc.uboKycComplete,
            description:
              'All beneficial owners (>25% ownership) must complete KYC',
          },
          businessAddress: {
            status: businessKyc.businessAddressStatus,
            completedAt: businessKyc.businessAddressCompletedAt,
            verified: businessKyc.addressVerified,
            description: 'Verify business operating address',
          },
          sanctionsScreening: {
            status: businessKyc.sanctionsScreeningStatus,
            completedAt: businessKyc.sanctionsScreeningCompletedAt,
            verified: businessKyc.sanctionsClean,
            description:
              'Screen company, directors, and UBOs against sanctions lists',
          },
          businessActivity: {
            status: businessKyc.businessActivityStatus,
            completedAt: businessKyc.businessActivityCompletedAt,
            verified: businessKyc.activityVerified,
            description: 'Verify business activities and operations',
          },
          riskAssessment: {
            status: businessKyc.riskAssessmentStatus,
            completedAt: businessKyc.riskAssessmentCompletedAt,
            riskScore: businessKyc.riskScore,
            description: 'Assess overall business risk profile',
          },
        },

        verificationStatus: {
          overall: {
            status: businessKyc.overallStatus,
            progress: businessKyc.overallProgress,
            rejectionReason: businessKyc.rejectionReason,
          },
          steps: {
            businessRegistration: {
              status: businessKyc.businessRegistrationStatus,
              rejectionReason: null,
            },
            companyDocuments: {
              status: businessKyc.companyDocumentsStatus,
              rejectionReason: null,
            },
            directorsKyc: {
              status: businessKyc.directorsKycStatus,
              rejectionReason: null,
            },
            uboVerification: {
              status: businessKyc.uboVerificationStatus,
              rejectionReason: null,
            },
            businessAddress: {
              status: businessKyc.businessAddressStatus,
              rejectionReason: null,
            },
            sanctionsScreening: {
              status: businessKyc.sanctionsScreeningStatus,
              rejectionReason: null,
            },
            businessActivity: {
              status: businessKyc.businessActivityStatus,
              rejectionReason: null,
            },
            riskAssessment: {
              status: businessKyc.riskAssessmentStatus,
              rejectionReason: null,
            },
          },
        },

        documents: {
          registration: {
            certificateOfIncorporation:
              businessKyc.certificateOfIncorporationUrl,
            taxCertificate: businessKyc.taxCertificateUrl,
            articlesOfAssociation: businessKyc.articlesOfAssociationUrl,
            tradingLicense: businessKyc.tradingLicenseUrl,
            sectorLicense: businessKyc.sectorLicenseUrl,
          },
          addressProof: {
            proofOfBusinessAddress: businessKyc.proofOfBusinessAddressUrl,
            utilityBill: businessKyc.utilityBillUrl,
          },
          financial: {
            bankStatement: businessKyc.bankStatementUrl,
          },
          corporate: {
            boardResolution: businessKyc.boardResolutionUrl,
            shareholderRegister: businessKyc.shareholderRegisterUrl,
          },
          representativeId: {
            front: businessKyc.representativeIdFrontUrl,
            back: businessKyc.representativeIdBackUrl,
            proofOfAuthority: businessKyc.representativeProofOfAuthorityUrl,
          },
        },

        timestamps: {
          submittedAt: businessKyc.submittedAt,
          reviewedAt: businessKyc.reviewedAt,
          reviewedBy: businessKyc.reviewedBy,
        },

        rejection: businessKyc.rejectionReason
          ? { reason: businessKyc.rejectionReason }
          : null,

        businessProfile: businessKyc.businessProfile,
      };
    }

    throw new NotFoundException('KYC record not found');
  }

  // Get all pending KYC submissions (for admin dashboard)
  async getPendingKyc(
    type?: 'standard' | 'business',
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    let standardRecords: Array<
      KycRecord & {
        user: {
          id: string;
          email: string;
          phone: string | null;
          firstName: string | null;
          lastName: string | null;
        };
      }
    > = [];
    let businessRecords: Array<
      BusinessKycRecord & {
        businessProfile: {
          id: string;
          userId: string;
          businessName: string;
          businessEmail: string;
          businessPhone: string;
          businessType: string;
          registrationNumber: string;
        };
      }
    > = [];
    let totalStandard = 0;
    let totalBusiness = 0;

    // Fetch based on type filter
    if (!type || type === 'standard') {
      [standardRecords, totalStandard] = await Promise.all([
        this.prisma.kycRecord.findMany({
          where: {
            OR: [
              { overallStatus: 'PENDING' },
              { overallStatus: 'IN_PROGRESS' },
            ],
          },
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
          orderBy: { submittedAt: 'desc' },
        }) as Promise<
          Array<
            KycRecord & {
              user: {
                id: string;
                email: string;
                phone: string | null;
                firstName: string | null;
                lastName: string | null;
              };
            }
          >
        >,
        this.prisma.kycRecord.count({
          where: {
            OR: [
              { overallStatus: 'PENDING' },
              { overallStatus: 'IN_PROGRESS' },
            ],
          },
        }),
      ]);
    }

    if (!type || type === 'business') {
      [businessRecords, totalBusiness] = await Promise.all([
        this.prisma.businessKycRecord.findMany({
          where: {
            OR: [
              { overallStatus: 'PENDING' },
              { overallStatus: 'IN_PROGRESS' },
            ],
          },
          include: {
            businessProfile: {
              select: {
                id: true,
                userId: true,
                businessName: true,
                businessEmail: true,
                businessPhone: true,
                businessType: true,
                registrationNumber: true,
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        }),
        this.prisma.businessKycRecord.count({
          where: {
            OR: [
              { overallStatus: 'PENDING' },
              { overallStatus: 'IN_PROGRESS' },
            ],
          },
        }),
      ]);
    }

    // Transform individual records
    const transformedIndividual = standardRecords.map((record) => ({
      id: record.id,
      userId: record.userId,
      type: 'STANDARD' as const,
      name: `${record.firstName} ${record.lastName}`,
      email: record.user.email,
      phone: record.user.phone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: record.firstName,
      lastName: record.lastName,
      idType: record.idType,
      idNumber: record.idNumber,
      businessName: null,
      businessRegistrationNumber: null,
      businessType: null,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Transform business records
    const transformedBusiness = businessRecords.map((record) => ({
      id: record.id,
      userId: record.businessProfile.userId,
      type: 'BUSINESS' as const,
      name: record.legalEntityName || record.businessProfile.businessName,
      email: record.contactEmail || record.businessProfile.businessEmail,
      phone: record.contactPhoneNumber || record.businessProfile.businessPhone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: null,
      lastName: null,
      idType: null,
      idNumber: null,
      businessName:
        record.legalEntityName || record.businessProfile.businessName,
      businessRegistrationNumber:
        record.businessRegistrationNumber ||
        record.businessProfile.registrationNumber,
      businessType: record.businessType || record.businessProfile.businessType,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Combine and sort
    const allRecords = [...transformedIndividual, ...transformedBusiness].sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

    // Apply pagination
    const paginatedRecords = allRecords.slice(skip, skip + limit);
    const total = totalStandard + totalBusiness;

    return {
      data: paginatedRecords,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        type: type || 'all',
      },
    };
  }

  // get approved KYC submissions (for admin dashboard)
  async getApprovedKyc(
    type?: 'standard' | 'business',
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    let standardRecords: Array<
      KycRecord & {
        user: {
          id: string;
          email: string;
          phone: string | null;
          firstName: string | null;
          lastName: string | null;
        };
      }
    > = [];
    let businessRecords: Array<
      BusinessKycRecord & {
        businessProfile: {
          id: string;
          userId: string;
          businessName: string;
          businessEmail: string;
          businessPhone: string;
          businessType: string;
          registrationNumber: string;
        };
      }
    > = [];
    let totalStandard = 0;
    let totalBusiness = 0;

    // Fetch based on type filter
    if (!type || type === 'standard') {
      [standardRecords, totalStandard] = await Promise.all([
        this.prisma.kycRecord.findMany({
          where: {
            overallStatus: 'VERIFIED',
          },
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
          orderBy: { submittedAt: 'desc' },
        }) as Promise<
          Array<
            KycRecord & {
              user: {
                id: string;
                email: string;
                phone: string | null;
                firstName: string | null;
                lastName: string | null;
              };
            }
          >
        >,
        this.prisma.kycRecord.count({
          where: {
            overallStatus: 'VERIFIED',
          },
        }),
      ]);
    }

    if (!type || type === 'business') {
      [businessRecords, totalBusiness] = await Promise.all([
        this.prisma.businessKycRecord.findMany({
          where: {
            overallStatus: 'VERIFIED',
          },
          include: {
            businessProfile: {
              select: {
                id: true,
                userId: true,
                businessName: true,
                businessEmail: true,
                businessPhone: true,
                businessType: true,
                registrationNumber: true,
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        }),
        this.prisma.businessKycRecord.count({
          where: {
            overallStatus: 'VERIFIED',
          },
        }),
      ]);
    }

    // Transform individual records
    const transformedIndividual = standardRecords.map((record) => ({
      id: record.id,
      userId: record.userId,
      type: 'STANDARD' as const,
      name: `${record.firstName} ${record.lastName}`,
      email: record.user.email,
      phone: record.user.phone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: record.firstName,
      lastName: record.lastName,
      idType: record.idType,
      idNumber: record.idNumber,
      businessName: null,
      businessRegistrationNumber: null,
      businessType: null,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Transform business records
    const transformedBusiness = businessRecords.map((record) => ({
      id: record.id,
      userId: record.businessProfile.userId,
      type: 'BUSINESS' as const,
      name: record.legalEntityName || record.businessProfile.businessName,
      email: record.contactEmail || record.businessProfile.businessEmail,
      phone: record.contactPhoneNumber || record.businessProfile.businessPhone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: null,
      lastName: null,
      idType: null,
      idNumber: null,
      businessName:
        record.legalEntityName || record.businessProfile.businessName,
      businessRegistrationNumber:
        record.businessRegistrationNumber ||
        record.businessProfile.registrationNumber,
      businessType: record.businessType || record.businessProfile.businessType,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Combine and sort
    const allRecords = [...transformedIndividual, ...transformedBusiness].sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

    // Apply pagination
    const paginatedRecords = allRecords.slice(skip, skip + limit);
    const total = totalStandard + totalBusiness;

    return {
      data: paginatedRecords,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        type: type || 'all',
      },
    };
  }

  // get failed KYC submissions (for admin dashboard)
  async getFailedKyc(
    type?: 'standard' | 'business',
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    let standardRecords: Array<
      KycRecord & {
        user: {
          id: string;
          email: string;
          phone: string | null;
          firstName: string | null;
          lastName: string | null;
        };
      }
    > = [];
    let businessRecords: Array<
      BusinessKycRecord & {
        businessProfile: {
          id: string;
          userId: string;
          businessName: string;
          businessEmail: string;
          businessPhone: string;
          businessType: string;
          registrationNumber: string;
        };
      }
    > = [];
    let totalStandard = 0;
    let totalBusiness = 0;

    // Fetch based on type filter
    if (!type || type === 'standard') {
      [standardRecords, totalStandard] = await Promise.all([
        this.prisma.kycRecord.findMany({
          where: {
            overallStatus: 'REJECTED',
          },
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
          orderBy: { submittedAt: 'desc' },
        }) as Promise<
          Array<
            KycRecord & {
              user: {
                id: string;
                email: string;
                phone: string | null;
                firstName: string | null;
                lastName: string | null;
              };
            }
          >
        >,
        this.prisma.kycRecord.count({
          where: {
            overallStatus: 'REJECTED',
          },
        }),
      ]);
    }

    if (!type || type === 'business') {
      [businessRecords, totalBusiness] = await Promise.all([
        this.prisma.businessKycRecord.findMany({
          where: {
            overallStatus: 'REJECTED',
          },
          include: {
            businessProfile: {
              select: {
                id: true,
                userId: true,
                businessName: true,
                businessEmail: true,
                businessPhone: true,
                businessType: true,
                registrationNumber: true,
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        }),
        this.prisma.businessKycRecord.count({
          where: {
            overallStatus: 'REJECTED',
          },
        }),
      ]);
    }

    // Transform individual records
    const transformedIndividual = standardRecords.map((record) => ({
      id: record.id,
      userId: record.userId,
      type: 'STANDARD' as const,
      name: `${record.firstName} ${record.lastName}`,
      email: record.user.email,
      phone: record.user.phone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: record.firstName,
      lastName: record.lastName,
      idType: record.idType,
      idNumber: record.idNumber,
      businessName: null,
      businessRegistrationNumber: null,
      businessType: null,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Transform business records
    const transformedBusiness = businessRecords.map((record) => ({
      id: record.id,
      userId: record.businessProfile.userId,
      type: 'BUSINESS' as const,
      name: record.legalEntityName || record.businessProfile.businessName,
      email: record.contactEmail || record.businessProfile.businessEmail,
      phone: record.contactPhoneNumber || record.businessProfile.businessPhone,
      status: record.overallStatus,
      progress: record.overallProgress,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason,
      firstName: null,
      lastName: null,
      idType: null,
      idNumber: null,
      businessName:
        record.legalEntityName || record.businessProfile.businessName,
      businessRegistrationNumber:
        record.businessRegistrationNumber ||
        record.businessProfile.registrationNumber,
      businessType: record.businessType || record.businessProfile.businessType,
      riskScore: record.riskScore,
      riskRating: record.riskScore ? record.riskScore.toUpperCase() : null,
      priority: this.calculatePriority(
        record.overallStatus,
        record.riskScore,
        record.submittedAt,
      ),
    }));

    // Combine and sort
    const allRecords = [...transformedIndividual, ...transformedBusiness].sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

    // Apply pagination
    const paginatedRecords = allRecords.slice(skip, skip + limit);
    const total = totalStandard + totalBusiness;

    return {
      data: paginatedRecords,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        type: type || 'all',
      },
    };
  }

  private calculatePriority(
    status: string,
    riskScore: string | null,
    submittedAt: Date,
  ): 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW' {
    if (
      riskScore === 'high' ||
      riskScore === 'HIGH' ||
      riskScore === 'very_high'
    ) {
      return 'URGENT';
    }
    if (riskScore === 'medium' || riskScore === 'MEDIUM') {
      return 'HIGH';
    }
    if (riskScore === 'low' || riskScore === 'LOW') {
      return 'LOW';
    }

    const daysSinceSubmission =
      (Date.now() - submittedAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceSubmission > 7) {
      return 'HIGH';
    }

    return 'MEDIUM';
  }

  // Get KYC statistics (for admin dashboard)
  async getKycStats() {
    // Fetch all data in parallel for performance
    const [
      // Individual KYC counts
      totalIndividual,
      individualPending,
      individualInProgress,
      individualVerified,
      individualRejected,

      // Business KYC counts
      totalBusiness,
      businessPending,
      businessInProgress,
      businessVerified,
      businessRejected,

      // Recent submissions
      recentIndividualSubmissions,
      recentBusinessSubmissions,

      // Risk distributions
      individualRiskDistribution,
      businessRiskDistribution,

      // Verification step completion rates
      individualStepCompletion,
      businessStepCompletion,

      // Monthly trends
      monthlyTrends,

      // Sanctions check status
      sanctionsStatus,
    ] = await Promise.all([
      // Individual KYC counts
      this.prisma.kycRecord.count(),
      this.prisma.kycRecord.count({ where: { overallStatus: 'PENDING' } }),
      this.prisma.kycRecord.count({ where: { overallStatus: 'IN_PROGRESS' } }),
      this.prisma.kycRecord.count({ where: { overallStatus: 'VERIFIED' } }),
      this.prisma.kycRecord.count({ where: { overallStatus: 'REJECTED' } }),

      // Business KYC counts
      this.prisma.businessKycRecord.count(),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'PENDING' },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'IN_PROGRESS' },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'VERIFIED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { overallStatus: 'REJECTED' },
      }),

      // Recent submissions (last 10)
      this.getRecentIndividualSubmissions(10),
      this.getRecentBusinessSubmissions(10),

      // Risk distributions
      this.getIndividualRiskDistribution(),
      this.getBusinessRiskDistribution(),

      // Step completion rates
      this.getIndividualStepCompletionRates(),
      this.getBusinessStepCompletionRates(),

      // Monthly trends (last 7 months)
      this.getMonthlyTrends(7),

      // Sanctions status
      this.getSanctionsCheckStatus(),
    ]);

    // Calculate totals
    const totalApplications = totalIndividual + totalBusiness;
    const totalPending = individualPending + businessPending;
    const totalInProgress = individualInProgress + businessInProgress;
    const totalVerified = individualVerified + businessVerified;
    const totalRejected = individualRejected + businessRejected;

    // Calculate processing times
    const individualProcessingTime =
      await this.calculateIndividualProcessingTime();
    const businessProcessingTime = await this.calculateBusinessProcessingTime();

    // Calculate compliance rate
    const totalProcessed = totalVerified + totalRejected;
    const complianceRate =
      totalProcessed > 0
        ? parseFloat(((totalVerified / totalProcessed) * 100).toFixed(1))
        : 0;

    // Combine recent submissions and sort by date
    const recentSubmissions = [
      ...recentIndividualSubmissions,
      ...recentBusinessSubmissions,
    ]
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      )
      .slice(0, 10);

    // Calculate average processing time
    const avgDays = (
      (individualProcessingTime.averageDays * totalIndividual +
        businessProcessingTime.averageDays * totalBusiness) /
      totalApplications
    ).toFixed(1);

    return {
      summary: {
        totalApplications,
        individualKyc: totalIndividual,
        businessKyc: totalBusiness,
        pending: totalPending,
        inProgress: totalInProgress,
        verified: totalVerified,
        rejected: totalRejected,
        averageProcessingTime: `${avgDays} days`,
        complianceRate,
      },

      statusBreakdown: {
        pending: {
          count: totalPending,
          percentage: parseFloat(
            ((totalPending / totalApplications) * 100).toFixed(1),
          ),
          individual: individualPending,
          business: businessPending,
        },
        inProgress: {
          count: totalInProgress,
          percentage: parseFloat(
            ((totalInProgress / totalApplications) * 100).toFixed(1),
          ),
          individual: individualInProgress,
          business: businessInProgress,
        },
        verified: {
          count: totalVerified,
          percentage: parseFloat(
            ((totalVerified / totalApplications) * 100).toFixed(1),
          ),
          individual: individualVerified,
          business: businessVerified,
        },
        rejected: {
          count: totalRejected,
          percentage: parseFloat(
            ((totalRejected / totalApplications) * 100).toFixed(1),
          ),
          individual: individualRejected,
          business: businessRejected,
        },
      },

      riskRatingDistribution: this.combineRiskDistributions(
        individualRiskDistribution,
        businessRiskDistribution,
        totalApplications,
      ),

      verificationStepCompletion: {
        individual: individualStepCompletion,
        business: businessStepCompletion,
      },

      processingTimeMetrics: {
        individual: individualProcessingTime,
        business: businessProcessingTime,
      },

      recentSubmissions,

      monthlyTrends,

      sanctionsCheckStatus: sanctionsStatus,

      complianceMetrics: {
        kycCompleteness: this.calculateKycCompleteness(
          totalVerified,
          totalApplications,
        ),
        documentVerificationRate: individualStepCompletion.documentValidation,
        sanctionsScreeningRate: (
          (individualStepCompletion.sanctionsScreening +
            businessStepCompletion.sanctionsScreening) /
          2
        ).toFixed(1),
        riskAssessmentCoverage: (
          (individualStepCompletion.riskScoring +
            businessStepCompletion.riskAssessment) /
          2
        ).toFixed(1),
      },
    };
  }

  // Helper methods

  private async getRecentIndividualSubmissions(limit: number) {
    const records = await this.prisma.kycRecord.findMany({
      take: limit,
      orderBy: { submittedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return records.map((record) => ({
      id: record.id,
      userId: record.userId,
      type: 'INDIVIDUAL',
      name: `${record.firstName} ${record.lastName}`,
      email: record.user.email,
      status: record.overallStatus,
      riskRating: record.riskScore || 'PENDING',
      submittedAt: record.submittedAt,
      verifiedAt: record.reviewedAt,
      rejectedAt:
        record.overallStatus === 'REJECTED' ? record.reviewedAt : null,
      rejectionReason: record.rejectionReason,
      progress: record.overallProgress,
    }));
  }

  private async getRecentBusinessSubmissions(limit: number) {
    const records = await this.prisma.businessKycRecord.findMany({
      take: limit,
      orderBy: { submittedAt: 'desc' },
      include: {
        businessProfile: {
          select: {
            id: true,
            businessName: true,
            businessEmail: true,
            userId: true,
          },
        },
      },
    });

    return records.map((record) => ({
      id: record.id,
      userId: record.businessProfile.userId,
      type: 'BUSINESS',
      name: record.legalEntityName || record.businessProfile.businessName,
      email: record.contactEmail || record.businessProfile.businessEmail,
      status: record.overallStatus,
      riskRating: record.riskScore || 'PENDING',
      submittedAt: record.submittedAt,
      verifiedAt: record.reviewedAt,
      rejectedAt:
        record.overallStatus === 'REJECTED' ? record.reviewedAt : null,
      rejectionReason: record.rejectionReason,
      progress: record.overallProgress,
    }));
  }

  private async getIndividualRiskDistribution() {
    const [low, medium, high, prohibited] = await Promise.all([
      this.prisma.kycRecord.count({ where: { riskScore: 'LOW' } }),
      this.prisma.kycRecord.count({ where: { riskScore: 'MEDIUM' } }),
      this.prisma.kycRecord.count({ where: { riskScore: 'HIGH' } }),
      this.prisma.kycRecord.count({ where: { riskScore: 'PROHIBITED' } }),
    ]);

    return { low, medium, high, prohibited };
  }

  private async getBusinessRiskDistribution() {
    const [low, medium, high, prohibited] = await Promise.all([
      this.prisma.businessKycRecord.count({ where: { riskScore: 'low' } }),
      this.prisma.businessKycRecord.count({ where: { riskScore: 'medium' } }),
      this.prisma.businessKycRecord.count({ where: { riskScore: 'high' } }),
      this.prisma.businessKycRecord.count({
        where: { riskScore: 'very_high' },
      }),
    ]);

    return { low, medium, high, prohibited };
  }

  private combineRiskDistributions(
    individual: {
      low: number;
      medium: number;
      high: number;
      prohibited: number;
    },
    business: { low: number; medium: number; high: number; prohibited: number },
    total: number,
  ) {
    const combined = {
      low: individual.low + business.low,
      medium: individual.medium + business.medium,
      high: individual.high + business.high,
      prohibited: individual.prohibited + business.prohibited,
    };

    return {
      low: {
        count: combined.low,
        percentage: parseFloat(((combined.low / total) * 100).toFixed(1)),
        label: 'LOW',
      },
      medium: {
        count: combined.medium,
        percentage: parseFloat(((combined.medium / total) * 100).toFixed(1)),
        label: 'MEDIUM',
      },
      high: {
        count: combined.high,
        percentage: parseFloat(((combined.high / total) * 100).toFixed(1)),
        label: 'HIGH',
      },
      prohibited: {
        count: combined.prohibited,
        percentage: parseFloat(
          ((combined.prohibited / total) * 100).toFixed(1),
        ),
        label: 'PROHIBITED',
      },
    };
  }

  private async getIndividualStepCompletionRates() {
    const total = await this.prisma.kycRecord.count();
    if (total === 0) {
      return {
        documentValidation: 0,
        faceMatch: 0,
        sanctionsScreening: 0,
        addressValidation: 0,
        riskScoring: 0,
        approvalAudit: 0,
      };
    }

    const [docValidation, faceMatch, sanctions, address, risk, approval] =
      await Promise.all([
        this.prisma.kycRecord.count({
          where: { documentValidationStatus: 'COMPLETED' },
        }),
        this.prisma.kycRecord.count({
          where: { faceMatchStatus: 'COMPLETED' },
        }),
        this.prisma.kycRecord.count({
          where: { sanctionsScreeningStatus: 'COMPLETED' },
        }),
        this.prisma.kycRecord.count({
          where: { addressValidationStatus: 'COMPLETED' },
        }),
        this.prisma.kycRecord.count({
          where: { riskScoringStatus: 'COMPLETED' },
        }),
        this.prisma.kycRecord.count({
          where: { approvalAuditStatus: 'COMPLETED' },
        }),
      ]);

    return {
      documentValidation: parseFloat(
        ((docValidation / total) * 100).toFixed(1),
      ),
      faceMatch: parseFloat(((faceMatch / total) * 100).toFixed(1)),
      sanctionsScreening: parseFloat(((sanctions / total) * 100).toFixed(1)),
      addressValidation: parseFloat(((address / total) * 100).toFixed(1)),
      riskScoring: parseFloat(((risk / total) * 100).toFixed(1)),
      approvalAudit: parseFloat(((approval / total) * 100).toFixed(1)),
    };
  }

  private async getBusinessStepCompletionRates() {
    const total = await this.prisma.businessKycRecord.count();
    if (total === 0) {
      return {
        businessRegistration: 0,
        companyDocuments: 0,
        directorsKyc: 0,
        uboVerification: 0,
        businessAddress: 0,
        sanctionsScreening: 0,
        businessActivity: 0,
        riskAssessment: 0,
      };
    }

    const [
      registration,
      documents,
      directors,
      ubo,
      address,
      sanctions,
      activity,
      risk,
    ] = await Promise.all([
      this.prisma.businessKycRecord.count({
        where: { businessRegistrationStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { companyDocumentsStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { directorsKycStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { uboVerificationStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { businessAddressStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { sanctionsScreeningStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { businessActivityStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { riskAssessmentStatus: 'COMPLETED' },
      }),
    ]);

    return {
      businessRegistration: parseFloat(
        ((registration / total) * 100).toFixed(1),
      ),
      companyDocuments: parseFloat(((documents / total) * 100).toFixed(1)),
      directorsKyc: parseFloat(((directors / total) * 100).toFixed(1)),
      uboVerification: parseFloat(((ubo / total) * 100).toFixed(1)),
      businessAddress: parseFloat(((address / total) * 100).toFixed(1)),
      sanctionsScreening: parseFloat(((sanctions / total) * 100).toFixed(1)),
      businessActivity: parseFloat(((activity / total) * 100).toFixed(1)),
      riskAssessment: parseFloat(((risk / total) * 100).toFixed(1)),
    };
  }

  private async calculateIndividualProcessingTime() {
    const verifiedRecords = await this.prisma.kycRecord.findMany({
      where: {
        overallStatus: 'VERIFIED',
        reviewedAt: { not: null },
      },
      select: {
        submittedAt: true,
        reviewedAt: true,
      },
    });

    if (verifiedRecords.length === 0) {
      return {
        average: '0 days',
        median: '0 days',
        fastest: '0 days',
        slowest: '0 days',
        averageDays: 0,
      };
    }

    const processingTimes = verifiedRecords.map((record) => {
      const diff = record.reviewedAt!.getTime() - record.submittedAt.getTime();
      return diff / (1000 * 60 * 60 * 24); // Convert to days
    });

    processingTimes.sort((a, b) => a - b);

    const average =
      processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length;
    const median = processingTimes[Math.floor(processingTimes.length / 2)];
    const fastest = processingTimes[0];
    const slowest = processingTimes[processingTimes.length - 1];

    return {
      average: `${average.toFixed(1)} days`,
      median: `${median.toFixed(1)} days`,
      fastest: `${fastest.toFixed(1)} days`,
      slowest: `${slowest.toFixed(1)} days`,
      averageDays: average,
    };
  }

  private async calculateBusinessProcessingTime() {
    const verifiedRecords = await this.prisma.businessKycRecord.findMany({
      where: {
        overallStatus: 'VERIFIED',
        reviewedAt: { not: null },
      },
      select: {
        submittedAt: true,
        reviewedAt: true,
      },
    });

    if (verifiedRecords.length === 0) {
      return {
        average: '0 days',
        median: '0 days',
        fastest: '0 days',
        slowest: '0 days',
        averageDays: 0,
      };
    }

    const processingTimes = verifiedRecords.map((record) => {
      const diff = record.reviewedAt!.getTime() - record.submittedAt.getTime();
      return diff / (1000 * 60 * 60 * 24);
    });

    processingTimes.sort((a, b) => a - b);

    const average =
      processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length;
    const median = processingTimes[Math.floor(processingTimes.length / 2)];
    const fastest = processingTimes[0];
    const slowest = processingTimes[processingTimes.length - 1];

    return {
      average: `${average.toFixed(1)} days`,
      median: `${median.toFixed(1)} days`,
      fastest: `${fastest.toFixed(1)} days`,
      slowest: `${slowest.toFixed(1)} days`,
      averageDays: average,
    };
  }

  private async getMonthlyTrends(months: number): Promise<
    Array<{
      month: string;
      submitted: number;
      verified: number;
      rejected: number;
    }>
  > {
    const trends = [] as Array<{
      month: string;
      submitted: number;
      verified: number;
      rejected: number;
    }>;

    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endOfMonth = new Date(
        now.getFullYear(),
        now.getMonth() - i + 1,
        0,
        23,
        59,
        59,
      );

      const [
        individualSubmitted,
        individualVerified,
        individualRejected,
        businessSubmitted,
        businessVerified,
        businessRejected,
      ] = await Promise.all([
        this.prisma.kycRecord.count({
          where: { submittedAt: { gte: startOfMonth, lte: endOfMonth } },
        }),
        this.prisma.kycRecord.count({
          where: {
            overallStatus: 'VERIFIED',
            reviewedAt: { gte: startOfMonth, lte: endOfMonth },
          },
        }),
        this.prisma.kycRecord.count({
          where: {
            overallStatus: 'REJECTED',
            reviewedAt: { gte: startOfMonth, lte: endOfMonth },
          },
        }),
        this.prisma.businessKycRecord.count({
          where: { submittedAt: { gte: startOfMonth, lte: endOfMonth } },
        }),
        this.prisma.businessKycRecord.count({
          where: {
            overallStatus: 'VERIFIED',
            reviewedAt: { gte: startOfMonth, lte: endOfMonth },
          },
        }),
        this.prisma.businessKycRecord.count({
          where: {
            overallStatus: 'REJECTED',
            reviewedAt: { gte: startOfMonth, lte: endOfMonth },
          },
        }),
      ]);

      const monthName = startOfMonth.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });

      const trendEntry = {
        month: monthName,
        submitted: individualSubmitted + businessSubmitted,
        verified: individualVerified + businessVerified,
        rejected: individualRejected + businessRejected,
      };

      trends.push(trendEntry);
    }

    return trends;
  }

  private async getSanctionsCheckStatus() {
    const [
      individualClear,
      individualPending,
      individualMatch,
      businessClear,
      businessPending,
      businessMatch,
    ] = await Promise.all([
      this.prisma.kycRecord.count({
        where: { sanctionsScreeningStatus: 'COMPLETED' },
      }),
      this.prisma.kycRecord.count({
        where: { sanctionsScreeningStatus: 'PENDING' },
      }),
      this.prisma.kycRecord.count({
        where: { sanctionsScreeningStatus: 'FAILED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { sanctionsScreeningStatus: 'COMPLETED' },
      }),
      this.prisma.businessKycRecord.count({
        where: { sanctionsScreeningStatus: 'PENDING' },
      }),
      this.prisma.businessKycRecord.count({
        where: { sanctionsScreeningStatus: 'FAILED' },
      }),
    ]);

    return {
      clear: individualClear + businessClear,
      pending: individualPending + businessPending,
      match: individualMatch + businessMatch,
      underReview: individualMatch + businessMatch, // Same as match for now
    };
  }

  private calculateKycCompleteness(verified: number, total: number): number {
    if (total === 0) return 0;
    return parseFloat(((verified / total) * 100).toFixed(1));
  }

  // Get pending steps for a KYC record (for admin to know what needs review)
  async getPendingSteps(kycRecordId: string) {
    console.log('Fetching pending steps for KYC record:', kycRecordId);
    const kycRecord = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!kycRecord) {
      throw new NotFoundException('KYC record not found');
    }

    const pendingSteps: Array<{
      step: string;
      status: 'PENDING' | 'IN_PROGRESS';
      name: string;
      description: string;
      currentRiskScore?: string | null;
    }> = [];

    if (
      kycRecord.documentValidationStatus === 'PENDING' ||
      kycRecord.documentValidationStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'documentValidation',
        status: kycRecord.documentValidationStatus,
        name: 'Document Validation',
        description:
          'All uploaded IDs and documents must be verified for authenticity',
      });
    }

    if (
      kycRecord.faceMatchStatus === 'PENDING' ||
      kycRecord.faceMatchStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'faceMatch',
        status: kycRecord.faceMatchStatus,
        name: 'Face Match Verification',
        description:
          'AI-powered face-matching or liveness detection for selfie validation',
      });
    }

    if (
      kycRecord.sanctionsScreeningStatus === 'PENDING' ||
      kycRecord.sanctionsScreeningStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'sanctionsScreening',
        status: kycRecord.sanctionsScreeningStatus,
        name: 'Sanctions & PEP Screening',
        description:
          'Users screened against global sanctions and politically exposed person lists',
      });
    }

    if (
      kycRecord.addressValidationStatus === 'PENDING' ||
      kycRecord.addressValidationStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'addressValidation',
        status: kycRecord.addressValidationStatus,
        name: 'Proof of Address Validation',
        description: 'Automated or manual verification of address documents',
      });
    }

    if (
      kycRecord.riskScoringStatus === 'PENDING' ||
      kycRecord.riskScoringStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'riskScoring',
        status: kycRecord.riskScoringStatus,
        name: 'Risk Scoring',
        description:
          'Assign low, medium, or high risk score for each user based on KYC data and screening',
        currentRiskScore: kycRecord.riskScore,
      });
    }

    if (
      kycRecord.approvalAuditStatus === 'PENDING' ||
      kycRecord.approvalAuditStatus === 'IN_PROGRESS'
    ) {
      pendingSteps.push({
        step: 'approvalAudit',
        status: kycRecord.approvalAuditStatus,
        name: 'Approval & Audit Trail',
        description:
          'Compliance team approves verified accounts and maintains audit logs for regulators',
      });
    }

    return {
      kycRecordId,
      totalSteps: 6,
      completedSteps: kycRecord.overallProgress,
      pendingSteps,
    };
  }

  // Helper: Check if any steps failed
  private hasFailedSteps(kycRecord: KycRecord): boolean {
    return [
      kycRecord.documentValidationStatus,
      kycRecord.faceMatchStatus,
      kycRecord.sanctionsScreeningStatus,
      kycRecord.addressValidationStatus,
      kycRecord.riskScoringStatus,
      kycRecord.approvalAuditStatus,
    ].some((status) => status === 'FAILED');
  }

  // Helper: Check if all steps completed
  private allStepsCompleted(kycRecord: KycRecord): boolean {
    return [
      kycRecord.documentValidationStatus,
      kycRecord.faceMatchStatus,
      kycRecord.sanctionsScreeningStatus,
      kycRecord.addressValidationStatus,
      kycRecord.riskScoringStatus,
      kycRecord.approvalAuditStatus,
    ].every((status) => status === 'COMPLETED');
  }

  // Manual review of a specific KYC step by admin
  // This should be able to use on both standard and business KYC records
  async manualReviewKycStep(
    kycRecordId: string,
    adminId: string,
    stepReview: ManualReviewKycDto & {
      step: string;
      status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS';
      reason?: string;
      notes?: string;
    },
  ) {
    // Try fetching as individual KYC first
    const individualKyc = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (individualKyc) {
      return this.reviewIndividualKycStep(kycRecordId, adminId, stepReview);
    }

    // Try fetching as business KYC
    const businessKyc = await this.prisma.businessKycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (businessKyc) {
      return this.reviewBusinessKycStep(kycRecordId, adminId, stepReview);
    }

    throw new NotFoundException('KYC record not found');
  }

  private async reviewIndividualKycStep(
    kycRecordId: string,
    adminId: string,
    stepReview: {
      step: string;
      status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS';
      reason?: string;
      notes?: string;
    },
  ) {
    type IndividualKycStep =
      | 'documentValidation'
      | 'faceMatch'
      | 'sanctionsScreening'
      | 'addressValidation'
      | 'riskScoring'
      | 'approvalAudit';

    const validSteps: IndividualKycStep[] = [
      'documentValidation',
      'faceMatch',
      'sanctionsScreening',
      'addressValidation',
      'riskScoring',
      'approvalAudit',
    ];

    if (!validSteps.includes(stepReview.step as IndividualKycStep)) {
      throw new BadRequestException(
        `Invalid step for individual KYC: ${stepReview.step}`,
      );
    }

    // Update the specific step
    await this.updateKycStep(
      kycRecordId,
      stepReview.step as IndividualKycStep,
      stepReview.status as VerificationStepStatus,
    );

    // If step failed, update rejection reason
    if (stepReview.status === 'FAILED') {
      await this.prisma.kycRecord.update({
        where: { id: kycRecordId },
        data: {
          rejectionReason:
            stepReview.reason || `${stepReview.step} failed manual review`,
        },
      });
    }

    // Recalculate progress
    await this.recalculateProgress(kycRecordId);

    // Check if all steps are completed or if any failed
    const updatedRecord = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!updatedRecord) {
      throw new NotFoundException('KYC record not found after update');
    }

    // If any step failed, mark entire KYC as rejected
    if (this.hasFailedSteps(updatedRecord)) {
      await this.failKycProcess(
        kycRecordId,
        stepReview.reason || 'One or more verification steps failed',
      );
    }

    // If all steps completed, approve automatically
    if (this.allStepsCompleted(updatedRecord)) {
      await this.approveKycRecord(kycRecordId, updatedRecord.userId, adminId);
    }

    return {
      success: true,
      type: 'INDIVIDUAL',
      message: `${stepReview.step} ${stepReview.status === 'COMPLETED' ? 'approved' : stepReview.status === 'FAILED' ? 'rejected' : 'updated'}`,
      kycRecord: updatedRecord,
    };
  }

  private async reviewBusinessKycStep(
    kycRecordId: string,
    adminId: string,
    stepReview: {
      step: string;
      status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS';
      reason?: string;
      notes?: string;
    },
  ) {
    const validSteps = [
      'businessRegistration',
      'companyDocuments',
      'directorsKyc',
      'uboVerification',
      'businessAddress',
      'sanctionsScreening',
      'businessActivity',
      'riskAssessment',
    ];

    if (!validSteps.includes(stepReview.step)) {
      throw new BadRequestException(
        `Invalid step for business KYC: ${stepReview.step}`,
      );
    }

    // Map step names to database fields
    const stepFieldMap: Record<
      string,
      { statusField: string; completedAtField: string; verifiedField?: string }
    > = {
      businessRegistration: {
        statusField: 'businessRegistrationStatus',
        completedAtField: 'businessRegistrationCompletedAt',
        verifiedField: 'registrationVerified',
      },
      companyDocuments: {
        statusField: 'companyDocumentsStatus',
        completedAtField: 'companyDocumentsCompletedAt',
        verifiedField: 'documentsVerified',
      },
      directorsKyc: {
        statusField: 'directorsKycStatus',
        completedAtField: 'directorsKycCompletedAt',
        verifiedField: 'directorKycComplete',
      },
      uboVerification: {
        statusField: 'uboVerificationStatus',
        completedAtField: 'uboVerificationCompletedAt',
        verifiedField: 'uboKycComplete',
      },
      businessAddress: {
        statusField: 'businessAddressStatus',
        completedAtField: 'businessAddressCompletedAt',
        verifiedField: 'addressVerified',
      },
      sanctionsScreening: {
        statusField: 'sanctionsScreeningStatus',
        completedAtField: 'sanctionsScreeningCompletedAt',
        verifiedField: 'sanctionsClean',
      },
      businessActivity: {
        statusField: 'businessActivityStatus',
        completedAtField: 'businessActivityCompletedAt',
        verifiedField: 'activityVerified',
      },
      riskAssessment: {
        statusField: 'riskAssessmentStatus',
        completedAtField: 'riskAssessmentCompletedAt',
      },
    };

    const stepFields = stepFieldMap[stepReview.step];
    const updateData: Prisma.BusinessKycRecordUpdateInput = {
      [stepFields.statusField]: stepReview.status,
    };

    // Set completedAt if completed or failed
    if (stepReview.status === 'COMPLETED' || stepReview.status === 'FAILED') {
      updateData[stepFields.completedAtField] = new Date();
    }

    // Set verified field if exists and status is completed
    if (stepFields.verifiedField && stepReview.status === 'COMPLETED') {
      updateData[stepFields.verifiedField] = true;
    } else if (stepFields.verifiedField && stepReview.status === 'FAILED') {
      updateData[stepFields.verifiedField] = false;
    }

    // If step failed, update rejection reason
    if (stepReview.status === 'FAILED') {
      updateData.rejectionReason =
        stepReview.reason || `${stepReview.step} failed manual review`;
    }

    // Update the business KYC record
    await this.prisma.businessKycRecord.update({
      where: { id: kycRecordId },
      data: updateData,
    });

    // Recalculate progress
    await this.recalculateBusinessKycProgress(kycRecordId);

    // Get updated record
    const updatedRecord = await this.prisma.businessKycRecord.findUnique({
      where: { id: kycRecordId },
      include: {
        businessProfile: {
          select: {
            id: true,
            userId: true,
          },
        },
      },
    });

    if (!updatedRecord) {
      throw new NotFoundException('Business KYC record not found after update');
    }

    // If any step failed, mark entire KYC as rejected
    if (this.hasBusinessFailedSteps(updatedRecord)) {
      await this.failBusinessKycProcess(
        kycRecordId,
        updatedRecord.businessProfile.id,
        stepReview.reason || 'One or more verification steps failed',
      );
    }

    // If all steps completed, approve automatically
    if (this.allBusinessStepsCompleted(updatedRecord)) {
      await this.approveBusinessKycRecord(
        kycRecordId,
        updatedRecord.businessProfile.userId,
        updatedRecord.businessProfile.id,
        adminId,
      );
    }

    return {
      success: true,
      type: 'BUSINESS',
      message: `${stepReview.step} ${stepReview.status === 'COMPLETED' ? 'approved' : stepReview.status === 'FAILED' ? 'rejected' : 'updated'}`,
      kycRecord: updatedRecord,
    };
  }

  // Helper methods for business KYC
  private async recalculateBusinessKycProgress(kycRecordId: string) {
    const record = await this.prisma.businessKycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!record) return;

    const steps = [
      record.businessRegistrationStatus,
      record.companyDocumentsStatus,
      record.directorsKycStatus,
      record.uboVerificationStatus,
      record.businessAddressStatus,
      record.sanctionsScreeningStatus,
      record.businessActivityStatus,
      record.riskAssessmentStatus,
    ];

    const completedSteps = steps.filter(
      (status) => status === 'COMPLETED',
    ).length;
    const progress = Math.round((completedSteps / steps.length) * 100);

    await this.prisma.businessKycRecord.update({
      where: { id: kycRecordId },
      data: { overallProgress: progress },
    });
  }

  private hasBusinessFailedSteps(record: BusinessKycRecord): boolean {
    return (
      record.businessRegistrationStatus === 'FAILED' ||
      record.companyDocumentsStatus === 'FAILED' ||
      record.directorsKycStatus === 'FAILED' ||
      record.uboVerificationStatus === 'FAILED' ||
      record.businessAddressStatus === 'FAILED' ||
      record.sanctionsScreeningStatus === 'FAILED' ||
      record.businessActivityStatus === 'FAILED' ||
      record.riskAssessmentStatus === 'FAILED'
    );
  }

  private allBusinessStepsCompleted(record: BusinessKycRecord): boolean {
    return (
      record.businessRegistrationStatus === 'COMPLETED' &&
      record.companyDocumentsStatus === 'COMPLETED' &&
      record.directorsKycStatus === 'COMPLETED' &&
      record.uboVerificationStatus === 'COMPLETED' &&
      record.businessAddressStatus === 'COMPLETED' &&
      record.sanctionsScreeningStatus === 'COMPLETED' &&
      record.businessActivityStatus === 'COMPLETED' &&
      record.riskAssessmentStatus === 'COMPLETED'
    );
  }

  private async failBusinessKycProcess(
    kycRecordId: string,
    businessProfileId: string,
    reason: string,
  ) {
    await this.prisma.$transaction([
      this.prisma.businessKycRecord.update({
        where: { id: kycRecordId },
        data: {
          overallStatus: 'REJECTED',
          rejectionReason: reason,
          reviewedAt: new Date(),
        },
      }),
      this.prisma.businessProfile.update({
        where: { id: businessProfileId },
        data: {
          kycStatus: 'REJECTED',
        },
      }),
    ]);
  }

  private async approveBusinessKycRecord(
    kycRecordId: string,
    userId: string,
    businessProfileId: string,
    adminId: string,
  ) {
    const now = new Date();
    const expiryDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      // Verify businessProfile exists before updating
      const businessProfile = await tx.businessProfile.findUnique({
        where: { id: businessProfileId },
      });

      if (!businessProfile) {
        throw new NotFoundException(
          `BusinessProfile with ID ${businessProfileId} not found`,
        );
      }

      await tx.businessKycRecord.update({
        where: { id: kycRecordId },
        data: {
          overallStatus: 'VERIFIED',
          reviewedAt: now,
          reviewedBy: adminId,
        },
      });

      await tx.businessProfile.update({
        where: { id: businessProfileId },
        data: {
          kycStatus: 'VERIFIED',
          kycVerifiedAt: now,
          kycExpiresAt: expiryDate,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          kycStatus: 'VERIFIED',
          kycVerifiedAt: now,
          kycExpiresAt: expiryDate,
        },
      });

      // Initialize transaction limits for the business
      await this.limitsService.initializeLimits(
        userId,
        KycTier.TIER_2,
        this.prisma,
      );
    });
  }

  // Recalculate overall progress and update status
  private async recalculateProgress(kycRecordId: string) {
    const kycRecord = await this.prisma.kycRecord.findUnique({
      where: { id: kycRecordId },
    });

    if (!kycRecord) return;

    const progress = this.calculateProgress(kycRecord);

    // Determine overall status based on progress and step statuses
    let overallStatus: KycStatus = 'PENDING';

    if (this.hasFailedSteps(kycRecord)) {
      overallStatus = 'REJECTED';
    } else if (progress === 6) {
      overallStatus = 'VERIFIED';
    } else if (progress > 0) {
      overallStatus = 'IN_PROGRESS';
    }

    await this.prisma.kycRecord.update({
      where: { id: kycRecordId },
      data: {
        overallProgress: progress,
        overallStatus,
      },
    });
  }
}
