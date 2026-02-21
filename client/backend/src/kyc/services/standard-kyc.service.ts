import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from 'src/prisma/prisma.service';
import { SubmitKycDto } from '../dto';
import { DocumentType, KycRecord, KycStatus } from '@prisma/client';
import { DocumentsService } from 'src/documents/documents.service';
import { UploadApiResponse } from 'cloudinary';
import { KycEventType, KycSubmittedEvent, KycType } from '../events/kyc.events';

@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentsService: DocumentsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Submit KYC for verification
   */
  async submitKyc(userId: string, kycData: SubmitKycDto) {
    // Check if user exists and is verified
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.emailVerified) {
      throw new BadRequestException('User not found or email not verified');
    }

    // Process files to get permanent storage URLs
    let uploadedDocumentFrontUrl: UploadApiResponse | null = null;
    let uploadedDocumentBackUrl: UploadApiResponse | null = null;
    let uploadedSelfieUrl: UploadApiResponse | null = null;

    try {
      if (kycData.documentFrontUrl) {
        uploadedDocumentFrontUrl = await this.documentsService.uploadDocument(
          kycData.documentFrontUrl,
          userId,
          'documentFront',
        );
      } else {
        throw new BadRequestException('Document front side is required.');
      }

      if (kycData.documentBackUrl) {
        uploadedDocumentBackUrl = await this.documentsService.uploadDocument(
          kycData.documentBackUrl,
          userId,
          'documentBack',
        );
      }

      if (kycData.selfieUrl) {
        uploadedSelfieUrl = await this.documentsService.uploadDocument(
          kycData.selfieUrl,
          userId,
          'selfie',
        );
      } else {
        throw new BadRequestException('Selfie is required for liveness check.');
      }
    } catch (error) {
      // Catch specific file service errors and rethrow as a controlled exception
      console.error('File upload error:', error);
      throw new InternalServerErrorException(
        'Error processing uploaded files. Please try again.',
      );
    }

    // Check if KYC already exists
    const existingKyc: KycRecord | null = await this.prisma.kycRecord.findFirst(
      {
        where: { userId },
      },
    );

    if (existingKyc) {
      if (existingKyc.overallStatus === 'VERIFIED') {
        throw new BadRequestException('KYC already verified');
      }

      // Check for in-flight submissions
      if (existingKyc.overallStatus === 'IN_PROGRESS') {
        throw new BadRequestException(
          'KYC submission already in progress. Wait for review.',
        );
      }
    }

    // ==========================================
    // Convert and Validate Dates
    // ==========================================

    // Convert dateOfBirth to Date object
    const dateOfBirth = new Date(kycData.dateOfBirth);
    if (isNaN(dateOfBirth.getTime())) {
      throw new BadRequestException('Invalid date of birth format');
    }

    // ==========================================
    // Create KYC Record
    // ==========================================

    const newKycRecord = await this.prisma.kycRecord.create({
      data: {
        userId,
        firstName: kycData.firstName,
        lastName: kycData.lastName,
        middleName: kycData.middleName || null,
        dateOfBirth: dateOfBirth,
        nationality: kycData.nationality,
        idType: kycData.idType as DocumentType,
        idNumber: kycData.idNumber,
        idExpiryDate: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ), // Expires in one year minimum

        // Uploaded document URLs
        documentFrontUrl: uploadedDocumentFrontUrl.secure_url,
        documentBackUrl: uploadedDocumentBackUrl
          ? uploadedDocumentBackUrl.secure_url
          : null,
        selfieUrl: uploadedSelfieUrl.secure_url,

        address: kycData.address,
        city: kycData.city,
        country: kycData.country,
      },
    });

    // Update user KYC status to IN_PROGRESS
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        kycStatus: 'IN_PROGRESS',
      },
    });

    // Emit submission event
    this.eventEmitter.emit(
      KycEventType.SUBMITTED,
      new KycSubmittedEvent(
        userId,
        newKycRecord.id,
        KycType.STANDARD,
        newKycRecord.idType || undefined,
        newKycRecord.nationality || undefined,
      ),
    );

    return {
      message: 'KYC submission received and is being processed',
      kycRecordId: newKycRecord.id,
    };
  }

  // Get detailed KYC information including all verification steps
  async getKycDetails(userId: string) {
    const kycRecord = await this.prisma.kycRecord.findFirst({
      where: { userId },
      orderBy: { submittedAt: 'desc' },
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

    if (!kycRecord) {
      throw new NotFoundException('KYC record not found for this user');
    }

    return {
      id: kycRecord.id,
      userId: kycRecord.userId,

      // Overall Status
      status: {
        overall: kycRecord.overallStatus,
        progress: kycRecord.overallProgress,
      },

      // Personal Information
      personalInfo: {
        firstName: kycRecord.firstName,
        lastName: kycRecord.lastName,
        middleName: kycRecord.middleName,
        dateOfBirth: kycRecord.dateOfBirth,
        nationality: kycRecord.nationality,
      },

      // Address Information
      addressInfo: {
        address: kycRecord.address,
        city: kycRecord.city,
        country: kycRecord.country,
      },

      // Identity Document
      identityDocument: {
        type: kycRecord.idType,
        number: kycRecord.idNumber,
        expiryDate: kycRecord.idExpiryDate,
      },

      // Uploaded Documents
      documents: {
        idFront: kycRecord.documentFrontUrl,
        idBack: kycRecord.documentBackUrl,
        selfie: kycRecord.selfieUrl,
        proofOfAddress: kycRecord.proofOfAddressUrl,
      },

      // Verification Steps
      verificationSteps: {
        documentValidation: {
          status: kycRecord.documentValidationStatus,
          completedAt: kycRecord.documentValidationCompletedAt,
          description: 'Verification of uploaded ID documents for authenticity',
        },
        faceMatch: {
          status: kycRecord.faceMatchStatus,
          completedAt: kycRecord.faceMatchCompletedAt,
          description: 'AI-powered face matching and liveness detection',
        },
        sanctionsScreening: {
          status: kycRecord.sanctionsScreeningStatus,
          completedAt: kycRecord.sanctionsScreeningCompletedAt,
          description: 'Screening against global sanctions and PEP lists',
        },
        addressValidation: {
          status: kycRecord.addressValidationStatus,
          completedAt: kycRecord.addressValidationCompletedAt,
          description: 'Verification of proof of address documents',
        },
        riskScoring: {
          status: kycRecord.riskScoringStatus,
          completedAt: kycRecord.riskScoringCompletedAt,
          score: kycRecord.riskScore,
          description:
            'Risk assessment based on KYC data and screening results',
        },
        approvalAudit: {
          status: kycRecord.approvalAuditStatus,
          completedAt: kycRecord.approvalAuditCompletedAt,
          description: 'Final compliance review and approval',
        },
      },

      // Timestamps
      timestamps: {
        submittedAt: kycRecord.submittedAt,
        reviewedAt: kycRecord.reviewedAt,
        reviewedBy: kycRecord.reviewedBy,
      },

      // Rejection (if any)
      rejection: kycRecord.rejectionReason
        ? { reason: kycRecord.rejectionReason }
        : null,

      // User Summary
      user: kycRecord.user,
    };
  }

  // Resubmit a failed KYC step
  async resubmitKyc(userId: string, kycData: Partial<SubmitKycDto>) {
    // Get the most recent KYC record
    const existingKyc = (await this.prisma.kycRecord.findFirst({
      where: { userId },
      orderBy: { submittedAt: 'desc' },
    })) as KycRecord;

    if (!existingKyc) {
      throw new NotFoundException('No KYC record found for this user');
    }

    // Only allow resubmission for rejected or failed records
    if (existingKyc.overallStatus === 'VERIFIED') {
      throw new BadRequestException('KYC already verified');
    }

    if (existingKyc.overallStatus === 'IN_PROGRESS') {
      throw new BadRequestException(
        'KYC verification is still in progress. Please wait for the current review to complete.',
      );
    }

    if (existingKyc.overallStatus !== KycStatus.REJECTED) {
      throw new BadRequestException(
        'KYC can only be resubmitted after rejection or failure',
      );
    }

    // Determine which fields need to be updated based on failed steps
    const updateData: Partial<KycRecord> = {
      overallStatus: 'IN_PROGRESS',
      overallProgress: 0,
      rejectionReason: null,
      reviewedAt: null,
      reviewedBy: null,
    };

    // Reset failed verification steps
    if (existingKyc.documentValidationStatus === 'FAILED') {
      updateData.documentValidationStatus = 'PENDING';
      updateData.documentValidationCompletedAt = null;
    }
    if (existingKyc.faceMatchStatus === 'FAILED') {
      updateData.faceMatchStatus = 'PENDING';
      updateData.faceMatchCompletedAt = null;
    }
    if (existingKyc.sanctionsScreeningStatus === 'FAILED') {
      updateData.sanctionsScreeningStatus = 'PENDING';
      updateData.sanctionsScreeningCompletedAt = null;
    }
    if (existingKyc.addressValidationStatus === 'FAILED') {
      updateData.addressValidationStatus = 'PENDING';
      updateData.addressValidationCompletedAt = null;
    }
    if (existingKyc.riskScoringStatus === 'FAILED') {
      updateData.riskScoringStatus = 'PENDING';
      updateData.riskScoringCompletedAt = null;
      updateData.riskScore = null;
    }
    if (existingKyc.approvalAuditStatus === 'FAILED') {
      updateData.approvalAuditStatus = 'PENDING';
      updateData.approvalAuditCompletedAt = null;
    }

    // Process new document uploads if provided
    try {
      if (kycData.documentFrontUrl) {
        const uploadedFront = await this.documentsService.uploadDocument(
          kycData.documentFrontUrl,
          userId,
          'documentFront',
        );
        updateData.documentFrontUrl = uploadedFront.secure_url;
      }

      if (kycData.documentBackUrl) {
        const uploadedBack = await this.documentsService.uploadDocument(
          kycData.documentBackUrl,
          userId,
          'documentBack',
        );
        updateData.documentBackUrl = uploadedBack.secure_url;
      }

      if (kycData.selfieUrl) {
        const uploadedSelfie = await this.documentsService.uploadDocument(
          kycData.selfieUrl,
          userId,
          'selfie',
        );
        updateData.selfieUrl = uploadedSelfie.secure_url;
      }
    } catch (error) {
      console.error('File upload error during resubmission:', error);
      throw new InternalServerErrorException(
        'Error processing uploaded files. Please try again.',
      );
    }

    // Update personal information if provided
    if (kycData.firstName) updateData.firstName = kycData.firstName;
    if (kycData.lastName) updateData.lastName = kycData.lastName;
    if (kycData.middleName !== undefined)
      updateData.middleName = kycData.middleName || null;

    if (kycData.dateOfBirth) {
      const dateOfBirth = new Date(kycData.dateOfBirth);
      if (isNaN(dateOfBirth.getTime())) {
        throw new BadRequestException('Invalid date of birth format');
      }
      updateData.dateOfBirth = dateOfBirth;
    }

    if (kycData.nationality) updateData.nationality = kycData.nationality;
    if (kycData.idType) updateData.idType = kycData.idType as DocumentType;
    if (kycData.idNumber) updateData.idNumber = kycData.idNumber;

    // Update address information if provided
    if (kycData.address) updateData.address = kycData.address;
    if (kycData.city) updateData.city = kycData.city;
    if (kycData.country) updateData.country = kycData.country;

    // Update the KYC record
    const updatedKycRecord = await this.prisma.kycRecord.update({
      where: { id: existingKyc.id },
      data: updateData,
    });

    // Update user KYC status back to IN_PROGRESS
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        kycStatus: 'IN_PROGRESS',
      },
    });

    return {
      message: 'KYC resubmission received and is being processed',
      kycRecordId: updatedKycRecord.id,
      updatedFields: Object.keys(updateData).filter(
        (key) => !key.includes('Status') && !key.includes('CompletedAt'),
      ),
    };
  }
}
