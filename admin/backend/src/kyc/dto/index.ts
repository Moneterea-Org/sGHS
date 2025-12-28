import { DocumentType } from '../../../prisma/generated';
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

  @IsEnum(DocumentType)
  idType: DocumentType;

  @IsString()
  idNumber: string;

  @IsDateString()
  submittedAt: string;

  @IsDateString()
  @IsOptional()
  idExpiryDate?: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  country: string;

  @IsString()
  documentFrontUrl: string;

  @IsString()
  @IsOptional()
  documentBackUrl?: string;

  @IsString()
  selfieUrl: string;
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

  @IsEnum(['COMPLETED', 'FAILED', 'IN_PROGRESS'])
  status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS';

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

  // Business Registration Documents
  @IsString()
  certificateOfIncorporationUrl: string;

  @IsString()
  taxCertificateUrl: string;

  @IsOptional()
  @IsString()
  articlesOfAssociationUrl?: string;

  @IsOptional()
  @IsString()
  tradingLicenseUrl?: string;

  @IsOptional()
  @IsString()
  sectorLicenseUrl?: string;

  // Address Proof
  @IsString()
  proofOfBusinessAddressUrl: string;

  @IsOptional()
  @IsString()
  utilityBillUrl?: string;

  // Banking Documents
  @IsOptional()
  @IsString()
  bankStatementUrl?: string;

  // Additional Documents
  @IsOptional()
  @IsString()
  boardResolutionUrl?: string;

  @IsOptional()
  @IsString()
  shareholderRegisterUrl?: string;

  // Representative Authorization
  @IsString()
  representativeName: string;

  @IsString()
  representativePosition: string;

  @IsEnum(['passport', 'national_id', 'drivers_license'])
  representativeIdType: string;

  @IsString()
  representativeIdNumber: string;

  @IsString()
  representativeIdFrontUrl: string;

  @IsOptional()
  @IsString()
  representativeIdBackUrl?: string;

  @IsString()
  representativeProofOfAuthorityUrl: string; // Board resolution appointing them

  // Beneficial Owners Information
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BeneficialOwnerDto)
  beneficialOwners: any[];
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

  @IsEnum(['passport', 'national_id', 'drivers_license'])
  idType: string;

  @IsString()
  idNumber: string;

  @IsString()
  idDocumentFrontUrl: string;

  @IsOptional()
  @IsString()
  idDocumentBackUrl?: string;

  @IsOptional()
  @IsString()
  proofOfAddressUrl?: string;

  @IsOptional()
  @IsString()
  userId?: string; // If they're already a user on the platform
}
