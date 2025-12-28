import { BusinessType } from '../../../prisma/generated';
import { Type } from 'class-transformer';
import {
  IsString,
  IsDateString,
  IsOptional,
  MinLength,
  MaxLength,
  IsEnum,
  IsArray,
  ValidateNested,
  IsBoolean,
} from 'class-validator';

export class SubmitKycDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  middleName?: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  nationality: string;

  @IsEnum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'])
  idType: string;

  @IsOptional()
  proofOfAddressUrl?: Express.Multer.File;

  @IsString()
  idNumber: string;

  @IsDateString()
  @IsOptional()
  idExpiryDate?: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  country: string;

  // FIX: Change type to Express.Multer.File and remove @IsString()
  // The file object contains properties like originalname, mimetype, etc.
  documentFrontUrl?: Express.Multer.File;

  // Note: Depending on the file processing, this is optional
  // based on the document type (e.g., Passport doesn't have a back).
  documentBackUrl?: Express.Multer.File;

  selfieUrl?: Express.Multer.File;
}

export class RejectKycDto {
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  reason: string;
}

export class ManualReviewKycStepDto {
  @IsEnum([
    'documentValidation',
    'faceMatch',
    'sanctionsScreening',
    'addressValidation',
    'riskScoring',
    'approvalAudit',
  ])
  step:
    | 'documentValidation'
    | 'faceMatch'
    | 'sanctionsScreening'
    | 'addressValidation'
    | 'riskScoring'
    | 'approvalAudit';

  @IsEnum(['COMPLETED', 'FAILED'])
  status: 'COMPLETED' | 'FAILED';

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkReviewStepsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManualReviewKycDto)
  stepReviews: ManualReviewKycDto[];
}

export class ManualReviewKycDto {
  @IsBoolean()
  approved: boolean;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  reviewNotes?: string;
}

export class OverrideStepDto {
  @IsString()
  step: string;

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkApproveKycDto {
  @IsArray()
  @IsString({ each: true })
  kycRecordIds: string[];
}

class RejectionItem {
  @IsString()
  kycRecordId: string;

  @IsString()
  reason: string;
}

export class BulkRejectKycDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RejectionItem)
  rejections: RejectionItem[];
}

export class RequestAdditionalDocumentsDto {
  @IsArray()
  @IsString({ each: true })
  documentsNeeded: string[];

  @IsString()
  message: string;
}

export class SubmitBusinessKycDto {
  @IsString()
  businessProfileId: string;

  // ============================================
  // BUSINESS INFORMATION
  // ============================================

  @IsString()
  legalEntityName: string;

  @IsString()
  businessRegistrationNumber: string;

  @IsString()
  businessType: BusinessType;

  @IsString()
  taxIdentificationNumber: string;

  @IsString()
  registeredAddress: string;

  @IsOptional()
  @IsString()
  operationalAddress?: string;

  @IsString()
  contactEmail: string;

  @IsString()
  contactPhoneNumber: string;

  @IsString()
  sourceOfFunds: string;

  // ============================================
  // BUSINESS PERSONNEL (parsed from JSON strings)
  // ============================================

  @IsOptional()
  @IsArray()
  directors?: any[];

  @IsOptional()
  @IsArray()
  shareholders?: any[];

  @IsOptional()
  @IsArray()
  authorizedSignatories?: any[];

  // ============================================
  // DOCUMENTS (Express.Multer.File from FormData)
  // ============================================

  // Business Registration Documents
  @IsOptional()
  certificateOfIncorporationUrl?: Express.Multer.File;

  @IsOptional()
  taxCertificateUrl?: Express.Multer.File;

  @IsOptional()
  articlesOfAssociationUrl?: Express.Multer.File;

  @IsOptional()
  tradingLicenseUrl?: Express.Multer.File;

  @IsOptional()
  sectorLicenseUrl?: Express.Multer.File;

  // Address Proof
  @IsOptional()
  proofOfBusinessAddressUrl?: Express.Multer.File;

  @IsOptional()
  utilityBillUrl?: Express.Multer.File;

  // Banking Documents
  @IsOptional()
  bankStatementUrl?: Express.Multer.File;

  // Additional Documents
  @IsOptional()
  boardResolutionUrl?: Express.Multer.File;

  @IsOptional()
  shareholderRegisterUrl?: Express.Multer.File;

  // ============================================
  // REPRESENTATIVE INFORMATION
  // ============================================

  @IsString()
  representativeName: string;

  @IsString()
  representativePosition: string;

  @IsString()
  representativeIdType: string;

  @IsString()
  representativeIdNumber: string;

  @IsOptional()
  representativeIdFrontUrl?: Express.Multer.File;

  @IsOptional()
  representativeIdBackUrl?: Express.Multer.File;

  @IsOptional()
  representativeProofOfAuthorityUrl?: Express.Multer.File;

  // ============================================
  // BENEFICIAL OWNERS
  // ============================================

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BeneficialOwnerDto)
  beneficialOwners?: BeneficialOwnerDto[];
}

export class BeneficialOwnerDto {
  @IsString()
  name: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  nationality: string;

  @IsString()
  ownershipPercentage: string; // e.g., "35%"

  @IsString()
  residentialAddress: string;

  @IsEnum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'])
  idType: string;

  @IsString()
  idNumber: string;

  @IsString()
  idDocumentFrontUrl: Express.Multer.File;

  @IsOptional()
  @IsString()
  idDocumentBackUrl?: Express.Multer.File;

  @IsOptional()
  @IsString()
  proofOfAddressUrl?: Express.Multer.File;

  @IsOptional()
  @IsString()
  userId?: string; // If they're already a user on the platform
}

export class ResubmitKycStepDto {
  @IsString()
  step: string;

  @IsString()
  reason: string;
}
