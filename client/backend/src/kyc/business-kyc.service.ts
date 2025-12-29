import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SubmitBusinessKycDto } from './dto';
import { DocumentsService } from 'src/documents/documents.service';
import { UploadApiResponse } from 'cloudinary';
import { InputJsonValue } from '../../../../shared-database/prisma/generated/client/runtime/library';

@Injectable()
export class BusinessKycService {
  constructor(
    private prisma: PrismaService,
    private readonly documentsService: DocumentsService,
  ) {}

  async submitBusinessKyc(userId: string, kycData: SubmitBusinessKycDto) {
    // Get business profile with all details
    const businessProfile = await this.prisma.businessProfile.findUnique({
      where: {
        id: kycData.businessProfileId,
        userId: userId,
      },
    });

    if (!businessProfile) {
      throw new NotFoundException('Business profile not found');
    }

    // Check if already verified
    if (businessProfile.kycStatus === 'VERIFIED') {
      throw new BadRequestException('Business KYC already verified');
    } else if (businessProfile.kycStatus === 'IN_PROGRESS') {
      throw new BadRequestException('Business KYC process already submitted');
    }

    // Upload files to get permanent storage URLs
    let uploadedCertificateOfIncorporationUrl: UploadApiResponse | null = null;
    let uploadedTaxCertificateUrl: UploadApiResponse | null = null;
    let uploadedArticlesOfAssociationUrl: UploadApiResponse | null = null;
    let uploadedTradingLicenseUrl: UploadApiResponse | null = null;
    let uploadedSectorLicenseUrl: UploadApiResponse | null = null;
    let uploadedProofOfBusinessAddressUrl: UploadApiResponse | null = null;
    let uploadedUtilityBillUrl: UploadApiResponse | null = null;
    let uploadedBankStatementUrl: UploadApiResponse | null = null;
    let uploadedBoardResolutionUrl: UploadApiResponse | null = null;
    let uploadedShareholderRegisterUrl: UploadApiResponse | null = null;
    let uploadedRepresentativeIdFrontUrl: UploadApiResponse | null = null;
    let uploadedRepresentativeIdBackUrl: UploadApiResponse | null = null;
    let uploadedRepresentativeProofOfAuthorityUrl: UploadApiResponse | null =
      null;

    try {
      // Upload each document if provided
      if (kycData.certificateOfIncorporationUrl) {
        uploadedCertificateOfIncorporationUrl =
          await this.documentsService.uploadDocument(
            kycData.certificateOfIncorporationUrl,
            userId,
            'certificateOfIncorporation',
          );
      }
      if (kycData.taxCertificateUrl) {
        uploadedTaxCertificateUrl = await this.documentsService.uploadDocument(
          kycData.taxCertificateUrl,
          userId,
          'taxCertificate',
        );
      }
      if (kycData.articlesOfAssociationUrl) {
        uploadedArticlesOfAssociationUrl =
          await this.documentsService.uploadDocument(
            kycData.articlesOfAssociationUrl,
            userId,
            'articlesOfAssociation',
          );
      }
      if (kycData.tradingLicenseUrl) {
        uploadedTradingLicenseUrl = await this.documentsService.uploadDocument(
          kycData.tradingLicenseUrl,
          userId,
          'tradingLicense',
        );
      }
      if (kycData.sectorLicenseUrl) {
        uploadedSectorLicenseUrl = await this.documentsService.uploadDocument(
          kycData.sectorLicenseUrl,
          userId,
          'sectorLicense',
        );
      }
      if (kycData.proofOfBusinessAddressUrl) {
        uploadedProofOfBusinessAddressUrl =
          await this.documentsService.uploadDocument(
            kycData.proofOfBusinessAddressUrl,
            userId,
            'proofOfBusinessAddress',
          );
      }
      if (kycData.utilityBillUrl) {
        uploadedUtilityBillUrl = await this.documentsService.uploadDocument(
          kycData.utilityBillUrl,
          userId,
          'utilityBill',
        );
      }
      if (kycData.bankStatementUrl) {
        uploadedBankStatementUrl = await this.documentsService.uploadDocument(
          kycData.bankStatementUrl,
          userId,
          'bankStatement',
        );
      }
      if (kycData.boardResolutionUrl) {
        uploadedBoardResolutionUrl = await this.documentsService.uploadDocument(
          kycData.boardResolutionUrl,
          userId,
          'boardResolution',
        );
      }
      if (kycData.shareholderRegisterUrl) {
        uploadedShareholderRegisterUrl =
          await this.documentsService.uploadDocument(
            kycData.shareholderRegisterUrl,
            userId,
            'shareholderRegister',
          );
      }
      if (kycData.representativeIdFrontUrl) {
        uploadedRepresentativeIdFrontUrl =
          await this.documentsService.uploadDocument(
            kycData.representativeIdFrontUrl,
            userId,
            'representativeIdFront',
          );
      }
      if (kycData.representativeIdBackUrl) {
        uploadedRepresentativeIdBackUrl =
          await this.documentsService.uploadDocument(
            kycData.representativeIdBackUrl,
            userId,
            'representativeIdBack',
          );
      }
      if (kycData.representativeProofOfAuthorityUrl) {
        uploadedRepresentativeProofOfAuthorityUrl =
          await this.documentsService.uploadDocument(
            kycData.representativeProofOfAuthorityUrl,
            userId,
            'representativeProofOfAuthority',
          );
      }
    } catch (error) {
      console.error('File upload error:', error);
      throw new BadRequestException('Failed to upload one or more files');
    }

    // Create business KYC record
    const businessKyc = await this.prisma.businessKycRecord.upsert({
      where: { businessProfileId: kycData.businessProfileId },
      create: {
        businessProfileId: kycData.businessProfileId,

        // Business Information
        legalEntityName: kycData.legalEntityName,
        businessRegistrationNumber: kycData.businessRegistrationNumber,
        businessType: kycData.businessType,
        taxIdentificationNumber: kycData.taxIdentificationNumber,
        registeredAddress: kycData.registeredAddress,
        operationalAddress: kycData.operationalAddress,
        contactEmail: kycData.contactEmail,
        contactPhoneNumber: kycData.contactPhoneNumber,
        sourceOfFunds: kycData.sourceOfFunds,

        // Business Personnel (JSON)
        directorsData: kycData.directors || [],
        shareholdersData: kycData.shareholders || [],
        authorizedSignatoriesData: kycData.authorizedSignatories || [],

        // Documents
        certificateOfIncorporationUrl:
          uploadedCertificateOfIncorporationUrl?.secure_url || '',
        taxCertificateUrl: uploadedTaxCertificateUrl?.secure_url || '',
        articlesOfAssociationUrl:
          uploadedArticlesOfAssociationUrl?.secure_url || '',
        tradingLicenseUrl: uploadedTradingLicenseUrl?.secure_url || '',
        sectorLicenseUrl: uploadedSectorLicenseUrl?.secure_url || '',
        proofOfBusinessAddressUrl:
          uploadedProofOfBusinessAddressUrl?.secure_url || '',
        utilityBillUrl: uploadedUtilityBillUrl?.secure_url || '',
        bankStatementUrl: uploadedBankStatementUrl?.secure_url || '',
        boardResolutionUrl: uploadedBoardResolutionUrl?.secure_url || '',
        shareholderRegisterUrl:
          uploadedShareholderRegisterUrl?.secure_url || '',

        // Representative Information
        representativeName: kycData.representativeName,
        representativePosition: kycData.representativePosition,
        representativeIdType: kycData.representativeIdType,
        representativeIdNumber: kycData.representativeIdNumber,
        representativeIdFrontUrl:
          uploadedRepresentativeIdFrontUrl?.secure_url || '',
        representativeIdBackUrl:
          uploadedRepresentativeIdBackUrl?.secure_url || '',
        representativeProofOfAuthorityUrl:
          uploadedRepresentativeProofOfAuthorityUrl?.secure_url || '',

        // Beneficial Owners
        beneficialOwnersData: (kycData.beneficialOwners ||
          []) as unknown as InputJsonValue,

        // Status
        overallStatus: 'PENDING',
        overallProgress: 0,
        submittedAt: new Date(),
      },
      update: {
        // Business Information
        legalEntityName: kycData.legalEntityName,
        businessRegistrationNumber: kycData.businessRegistrationNumber,
        businessType: kycData.businessType,
        taxIdentificationNumber: kycData.taxIdentificationNumber,
        registeredAddress: kycData.registeredAddress,
        operationalAddress: kycData.operationalAddress,
        contactEmail: kycData.contactEmail,
        contactPhoneNumber: kycData.contactPhoneNumber,
        sourceOfFunds: kycData.sourceOfFunds,

        // Business Personnel (JSON)
        directorsData: kycData.directors || [],
        shareholdersData: kycData.shareholders || [],
        authorizedSignatoriesData: kycData.authorizedSignatories || [],

        // Documents
        certificateOfIncorporationUrl:
          uploadedCertificateOfIncorporationUrl?.secure_url || '',
        taxCertificateUrl: uploadedTaxCertificateUrl?.secure_url || '',
        articlesOfAssociationUrl:
          uploadedArticlesOfAssociationUrl?.secure_url || '',
        tradingLicenseUrl: uploadedTradingLicenseUrl?.secure_url || '',
        sectorLicenseUrl: uploadedSectorLicenseUrl?.secure_url || '',
        proofOfBusinessAddressUrl:
          uploadedProofOfBusinessAddressUrl?.secure_url || '',
        utilityBillUrl: uploadedUtilityBillUrl?.secure_url || '',
        bankStatementUrl: uploadedBankStatementUrl?.secure_url || '',
        boardResolutionUrl: uploadedBoardResolutionUrl?.secure_url || '',
        shareholderRegisterUrl:
          uploadedShareholderRegisterUrl?.secure_url || '',

        // Representative Information
        representativeName: kycData.representativeName,
        representativePosition: kycData.representativePosition,
        representativeIdType: kycData.representativeIdType,
        representativeIdNumber: kycData.representativeIdNumber,
        representativeIdFrontUrl:
          uploadedRepresentativeIdFrontUrl?.secure_url || '',
        representativeIdBackUrl:
          uploadedRepresentativeIdBackUrl?.secure_url || '',
        representativeProofOfAuthorityUrl:
          uploadedRepresentativeProofOfAuthorityUrl?.secure_url || '',

        // Beneficial Owners
        beneficialOwnersData: (kycData.beneficialOwners ||
          []) as unknown as InputJsonValue,

        // Status
        overallStatus: 'PENDING',
        overallProgress: 0,
        submittedAt: new Date(),
        rejectionReason: null,

        // Reset all verification steps
        businessRegistrationStatus: 'PENDING',
        companyDocumentsStatus: 'PENDING',
        directorsKycStatus: 'PENDING',
        uboVerificationStatus: 'PENDING',
        businessAddressStatus: 'PENDING',
        sanctionsScreeningStatus: 'PENDING',
        businessActivityStatus: 'PENDING',
        riskAssessmentStatus: 'PENDING',
      },
    });

    if (!businessKyc) {
      throw new BadRequestException('Failed to create or update business KYC');
    }

    // Update user KYC status to IN_PROGRESS
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        kycStatus: 'IN_PROGRESS',
      },
    });

    // Update business profile with KYC details
    await this.prisma.businessProfile.update({
      where: { id: kycData.businessProfileId },
      data: {
        kycStatus: 'IN_PROGRESS',
        kycSubmittedAt: new Date(),
      },
    });

    return {
      message: 'Business KYC submission received and is being processed',
      businessKycId: businessKyc.id,
    };
  }

  // Get business KYC details
  async getBusinessKycDetails(userId: string) {
    // Get business profile
    const businessProfile = await this.prisma.businessProfile.findFirst({
      where: { userId: userId },
    });

    if (!businessProfile) {
      throw new NotFoundException('Business profile not found for user');
    }

    const businessProfileId = businessProfile.id;

    const businessKyc = await this.prisma.businessKycRecord.findUnique({
      where: { businessProfileId },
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
          },
        },
      },
    });

    if (!businessKyc) {
      throw new NotFoundException('Business KYC record not found');
    }

    // Organize response into logical sections
    return {
      id: businessKyc.id,
      businessProfileId: businessKyc.businessProfileId,

      // Business Profile Summary
      businessProfile: businessKyc.businessProfile,

      // Business Information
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

      // Business Personnel
      personnel: {
        directors: businessKyc.directorsData,
        shareholders: businessKyc.shareholdersData,
        authorizedSignatories: businessKyc.authorizedSignatoriesData,
        beneficialOwners: businessKyc.beneficialOwnersData,
      },

      // Representative Information
      representative: {
        name: businessKyc.representativeName,
        position: businessKyc.representativePosition,
        idType: businessKyc.representativeIdType,
        idNumber: businessKyc.representativeIdNumber,
      },

      // Documents
      documents: {
        registration: {
          certificateOfIncorporation: businessKyc.certificateOfIncorporationUrl,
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

      // Verification Status
      verificationStatus: {
        overall: {
          status: businessKyc.overallStatus,
          progress: businessKyc.overallProgress,
          rejectionReason: businessKyc.rejectionReason,
        },
        steps: {
          businessRegistration: {
            status: businessKyc.businessRegistrationStatus,
            completedAt: businessKyc.businessRegistrationCompletedAt,
            verified: businessKyc.registrationVerified,
          },
          companyDocuments: {
            status: businessKyc.companyDocumentsStatus,
            completedAt: businessKyc.companyDocumentsCompletedAt,
            verified: businessKyc.documentsVerified,
          },
          directorsKyc: {
            status: businessKyc.directorsKycStatus,
            completedAt: businessKyc.directorsKycCompletedAt,
            complete: businessKyc.directorKycComplete,
          },
          uboVerification: {
            status: businessKyc.uboVerificationStatus,
            completedAt: businessKyc.uboVerificationCompletedAt,
            complete: businessKyc.uboKycComplete,
          },
          businessAddress: {
            status: businessKyc.businessAddressStatus,
            completedAt: businessKyc.businessAddressCompletedAt,
            verified: businessKyc.addressVerified,
          },
          sanctionsScreening: {
            status: businessKyc.sanctionsScreeningStatus,
            completedAt: businessKyc.sanctionsScreeningCompletedAt,
            clean: businessKyc.sanctionsClean,
          },
          businessActivity: {
            status: businessKyc.businessActivityStatus,
            completedAt: businessKyc.businessActivityCompletedAt,
            verified: businessKyc.activityVerified,
          },
          riskAssessment: {
            status: businessKyc.riskAssessmentStatus,
            completedAt: businessKyc.riskAssessmentCompletedAt,
            score: businessKyc.riskScore,
          },
        },
      },

      // Timestamps
      timestamps: {
        submittedAt: businessKyc.submittedAt,
        reviewedAt: businessKyc.reviewedAt,
        reviewedBy: businessKyc.reviewedBy,
      },
    };
  }

  async resubmitBusinessKyc(
    userId: string,
    businessProfileId: string,
    kycData: Partial<SubmitBusinessKycDto>,
  ) {
    // Get the business KYC record
    const existingKyc = await this.prisma.businessKycRecord.findUnique({
      where: { businessProfileId },
      include: {
        businessProfile: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!existingKyc) {
      throw new NotFoundException('Business KYC record not found');
    }

    // Verify ownership
    if (existingKyc.businessProfile.userId !== userId) {
      throw new BadRequestException(
        'You do not have permission to update this business KYC',
      );
    }

    // Only allow resubmission for rejected or failed records
    if (existingKyc.overallStatus === 'VERIFIED') {
      throw new BadRequestException('Business KYC already verified');
    }

    if (existingKyc.overallStatus === 'IN_PROGRESS') {
      throw new BadRequestException(
        'Business KYC verification is still in progress. Please wait for the current review to complete.',
      );
    }

    if (existingKyc.overallStatus !== 'REJECTED') {
      throw new BadRequestException(
        'Business KYC can only be resubmitted after rejection or failure',
      );
    }

    // Build update data
    const updateData: Record<string, any> = {
      overallStatus: 'PENDING',
      overallProgress: 0,
      rejectionReason: null,
      reviewedAt: null,
      reviewedBy: null,
      submittedAt: new Date(),
    };

    // Reset failed verification steps
    if (existingKyc.businessRegistrationStatus === 'FAILED') {
      updateData.businessRegistrationStatus = 'PENDING';
      updateData.businessRegistrationCompletedAt = null;
      updateData.registrationVerified = false;
    }
    if (existingKyc.companyDocumentsStatus === 'FAILED') {
      updateData.companyDocumentsStatus = 'PENDING';
      updateData.companyDocumentsCompletedAt = null;
      updateData.documentsVerified = false;
    }
    if (existingKyc.directorsKycStatus === 'FAILED') {
      updateData.directorsKycStatus = 'PENDING';
      updateData.directorsKycCompletedAt = null;
      updateData.directorKycComplete = false;
    }
    if (existingKyc.uboVerificationStatus === 'FAILED') {
      updateData.uboVerificationStatus = 'PENDING';
      updateData.uboVerificationCompletedAt = null;
      updateData.uboKycComplete = false;
    }
    if (existingKyc.businessAddressStatus === 'FAILED') {
      updateData.businessAddressStatus = 'PENDING';
      updateData.businessAddressCompletedAt = null;
      updateData.addressVerified = false;
    }
    if (existingKyc.sanctionsScreeningStatus === 'FAILED') {
      updateData.sanctionsScreeningStatus = 'PENDING';
      updateData.sanctionsScreeningCompletedAt = null;
      updateData.sanctionsClean = false;
    }
    if (existingKyc.businessActivityStatus === 'FAILED') {
      updateData.businessActivityStatus = 'PENDING';
      updateData.businessActivityCompletedAt = null;
      updateData.activityVerified = false;
    }
    if (existingKyc.riskAssessmentStatus === 'FAILED') {
      updateData.riskAssessmentStatus = 'PENDING';
      updateData.riskAssessmentCompletedAt = null;
      updateData.riskScore = null;
    }

    // Process new document uploads if provided
    try {
      if (kycData.certificateOfIncorporationUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.certificateOfIncorporationUrl,
          userId,
          'certificateOfIncorporation',
        );
        updateData.certificateOfIncorporationUrl = uploaded.secure_url;
      }
      if (kycData.taxCertificateUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.taxCertificateUrl,
          userId,
          'taxCertificate',
        );
        updateData.taxCertificateUrl = uploaded.secure_url;
      }
      if (kycData.articlesOfAssociationUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.articlesOfAssociationUrl,
          userId,
          'articlesOfAssociation',
        );
        updateData.articlesOfAssociationUrl = uploaded.secure_url;
      }
      if (kycData.tradingLicenseUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.tradingLicenseUrl,
          userId,
          'tradingLicense',
        );
        updateData.tradingLicenseUrl = uploaded.secure_url;
      }
      if (kycData.sectorLicenseUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.sectorLicenseUrl,
          userId,
          'sectorLicense',
        );
        updateData.sectorLicenseUrl = uploaded.secure_url;
      }
      if (kycData.proofOfBusinessAddressUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.proofOfBusinessAddressUrl,
          userId,
          'proofOfBusinessAddress',
        );
        updateData.proofOfBusinessAddressUrl = uploaded.secure_url;
      }
      if (kycData.utilityBillUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.utilityBillUrl,
          userId,
          'utilityBill',
        );
        updateData.utilityBillUrl = uploaded.secure_url;
      }
      if (kycData.bankStatementUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.bankStatementUrl,
          userId,
          'bankStatement',
        );
        updateData.bankStatementUrl = uploaded.secure_url;
      }
      if (kycData.boardResolutionUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.boardResolutionUrl,
          userId,
          'boardResolution',
        );
        updateData.boardResolutionUrl = uploaded.secure_url;
      }
      if (kycData.shareholderRegisterUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.shareholderRegisterUrl,
          userId,
          'shareholderRegister',
        );
        updateData.shareholderRegisterUrl = uploaded.secure_url;
      }
      if (kycData.representativeIdFrontUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.representativeIdFrontUrl,
          userId,
          'representativeIdFront',
        );
        updateData.representativeIdFrontUrl = uploaded.secure_url;
      }
      if (kycData.representativeIdBackUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.representativeIdBackUrl,
          userId,
          'representativeIdBack',
        );
        updateData.representativeIdBackUrl = uploaded.secure_url;
      }
      if (kycData.representativeProofOfAuthorityUrl) {
        const uploaded = await this.documentsService.uploadDocument(
          kycData.representativeProofOfAuthorityUrl,
          userId,
          'representativeProofOfAuthority',
        );
        updateData.representativeProofOfAuthorityUrl = uploaded.secure_url;
      }
    } catch (error) {
      console.error('File upload error during resubmission:', error);
      throw new BadRequestException(
        'Failed to upload one or more files. Please try again.',
      );
    }

    // Update business information if provided
    if (kycData.legalEntityName)
      updateData.legalEntityName = kycData.legalEntityName;
    if (kycData.businessRegistrationNumber)
      updateData.businessRegistrationNumber =
        kycData.businessRegistrationNumber;
    if (kycData.businessType) updateData.businessType = kycData.businessType;
    if (kycData.taxIdentificationNumber)
      updateData.taxIdentificationNumber = kycData.taxIdentificationNumber;
    if (kycData.registeredAddress)
      updateData.registeredAddress = kycData.registeredAddress;
    if (kycData.operationalAddress)
      updateData.operationalAddress = kycData.operationalAddress;
    if (kycData.contactEmail) updateData.contactEmail = kycData.contactEmail;
    if (kycData.contactPhoneNumber)
      updateData.contactPhoneNumber = kycData.contactPhoneNumber;
    if (kycData.sourceOfFunds) updateData.sourceOfFunds = kycData.sourceOfFunds;

    // Update personnel data if provided
    if (kycData.directors) updateData.directorsData = kycData.directors;
    if (kycData.shareholders)
      updateData.shareholdersData = kycData.shareholders;
    if (kycData.authorizedSignatories)
      updateData.authorizedSignatoriesData = kycData.authorizedSignatories;
    if (kycData.beneficialOwners)
      updateData.beneficialOwnersData =
        kycData.beneficialOwners as unknown as InputJsonValue;

    // Update representative information if provided
    if (kycData.representativeName)
      updateData.representativeName = kycData.representativeName;
    if (kycData.representativePosition)
      updateData.representativePosition = kycData.representativePosition;
    if (kycData.representativeIdType)
      updateData.representativeIdType = kycData.representativeIdType;
    if (kycData.representativeIdNumber)
      updateData.representativeIdNumber = kycData.representativeIdNumber;

    // Update the business KYC record
    const updatedKycRecord = await this.prisma.businessKycRecord.update({
      where: { id: existingKyc.id },
      data: updateData,
    });

    // Update business profile status
    await this.prisma.businessProfile.update({
      where: { id: businessProfileId },
      data: {
        kycStatus: 'IN_PROGRESS',
        kycSubmittedAt: new Date(),
      },
    });

    // Update user KYC status
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        kycStatus: 'IN_PROGRESS',
      },
    });

    return {
      message: 'Business KYC resubmission received and is being processed',
      businessKycId: updatedKycRecord.id,
      updatedFields: Object.keys(updateData).filter(
        (key) =>
          !key.includes('Status') &&
          !key.includes('CompletedAt') &&
          !key.includes('Verified') &&
          !key.includes('Complete') &&
          !key.includes('Clean'),
      ),
    };
  }
}
