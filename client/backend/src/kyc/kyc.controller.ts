import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { KycService } from './standard-kyc.service';
import { SubmitKycDto, SubmitBusinessKycDto, BeneficialOwnerDto } from './dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import { UsersService } from 'src/users/user.service';
import { BusinessKycService } from './business-kyc.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { BusinessType, DocumentType } from '../../prisma/generated';

@Controller('kyc')
export class KycController {
  constructor(
    private readonly usersService: UsersService,
    private readonly kycService: KycService,
    private readonly kycBusinessService: BusinessKycService,
  ) {}

  // ========== USER ENDPOINTS ==========

  /**
   * Submit KYC for verification
   * POST /kyc/submit
   */
  @Post('submit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor([
      // Individual KYC files - MATCH FRONTEND NAMES
      { name: 'idDocumentFront', maxCount: 1 },
      { name: 'idDocumentBack', maxCount: 1 },
      { name: 'selfieVerification', maxCount: 1 },
      { name: 'proofOfAddress', maxCount: 1 }, // Individual proof of address
      // Business KYC files
      { name: 'certificateOfIncorporation', maxCount: 1 },
      { name: 'taxCertificate', maxCount: 1 },
      { name: 'articlesOfAssociation', maxCount: 1 },
      { name: 'tradingLicense', maxCount: 1 },
      { name: 'sectorLicense', maxCount: 1 },
      { name: 'utilityBill', maxCount: 1 },
      { name: 'bankStatement', maxCount: 1 },
      { name: 'boardResolution', maxCount: 1 },
      { name: 'shareholderRegister', maxCount: 1 },
      { name: 'representativeIdFront', maxCount: 1 },
      { name: 'representativeIdBack', maxCount: 1 },
      { name: 'representativeProofOfAuthority', maxCount: 1 },
    ]),
  )
  async submitKyc(
    @CurrentUserId() userId: string,
    @UploadedFiles()
    files: {
      // Individual KYC - MATCH FRONTEND NAMES
      idDocumentFront?: Express.Multer.File[];
      idDocumentBack?: Express.Multer.File[];
      selfieVerification?: Express.Multer.File[];
      proofOfAddress?: Express.Multer.File[]; // Used for both individual and business
      // Business KYC
      certificateOfIncorporation?: Express.Multer.File[];
      taxCertificate?: Express.Multer.File[];
      articlesOfAssociation?: Express.Multer.File[];
      tradingLicense?: Express.Multer.File[];
      sectorLicense?: Express.Multer.File[];
      utilityBill?: Express.Multer.File[];
      bankStatement?: Express.Multer.File[];
      boardResolution?: Express.Multer.File[];
      shareholderRegister?: Express.Multer.File[];
      representativeIdFront?: Express.Multer.File[];
      representativeIdBack?: Express.Multer.File[];
      representativeProofOfAuthority?: Express.Multer.File[];
    },
    @Body() formData: Record<string, string>,
  ) {
    const account = await this.usersService.findOne(userId);

    if (account.type === 'BUSINESS') {
      // Parse arrays from JSON strings
      let beneficialOwners: BeneficialOwnerDto[] = [];
      let directors: BeneficialOwnerDto[] = [];
      let shareholders: BeneficialOwnerDto[] = [];
      let authorizedSignatories: BeneficialOwnerDto[] = [];

      if (formData.beneficialOwners) {
        try {
          beneficialOwners = JSON.parse(
            formData.beneficialOwners,
          ) as BeneficialOwnerDto[];
        } catch {
          throw new BadRequestException('Invalid beneficialOwners format');
        }
      }

      if (formData.directors) {
        try {
          directors = JSON.parse(formData.directors) as BeneficialOwnerDto[];
        } catch {
          throw new BadRequestException('Invalid directors format');
        }
      }

      if (formData.shareholders) {
        try {
          shareholders = JSON.parse(
            formData.shareholders,
          ) as BeneficialOwnerDto[];
        } catch {
          throw new BadRequestException('Invalid shareholders format');
        }
      }

      if (formData.authorizedSignatories) {
        try {
          authorizedSignatories = JSON.parse(
            formData.authorizedSignatories,
          ) as BeneficialOwnerDto[];
        } catch {
          throw new BadRequestException('Invalid authorizedSignatories format');
        }
      }

      const businessKycDto: SubmitBusinessKycDto = {
        businessProfileId: formData.businessProfileId,
        // Files - MATCH FRONTEND NAMES
        certificateOfIncorporationUrl: files.certificateOfIncorporation?.[0],
        taxCertificateUrl: files.taxCertificate?.[0],
        articlesOfAssociationUrl: files.articlesOfAssociation?.[0],
        tradingLicenseUrl: files.tradingLicense?.[0],
        sectorLicenseUrl: files.sectorLicense?.[0],
        proofOfBusinessAddressUrl: files.proofOfAddress?.[0], // Frontend sends as 'proofOfAddress'
        utilityBillUrl: files.utilityBill?.[0],
        bankStatementUrl: files.bankStatement?.[0],
        boardResolutionUrl: files.boardResolution?.[0],
        shareholderRegisterUrl: files.shareholderRegister?.[0],
        representativeIdFrontUrl: files.representativeIdFront?.[0],
        representativeIdBackUrl: files.representativeIdBack?.[0],
        representativeProofOfAuthorityUrl:
          files.representativeProofOfAuthority?.[0],
        // Text fields from frontend
        representativeName: formData.representativeName,
        representativePosition: formData.representativePosition,
        representativeIdType: formData.representativeIdType,
        representativeIdNumber: formData.representativeIdNumber,
        beneficialOwners: beneficialOwners,
        // Additional fields the frontend sends
        legalEntityName: formData.legalEntityName,
        businessRegistrationNumber: formData.businessRegistrationNumber,
        businessType: formData.businessType as BusinessType,
        taxIdentificationNumber: formData.taxIdentificationNumber,
        registeredAddress: formData.registeredAddress,
        operationalAddress: formData.operationalAddress,
        contactEmail: formData.contactEmail,
        contactPhoneNumber: formData.contactPhoneNumber,
        sourceOfFunds: formData.sourceOfFunds,
        directors: directors,
        shareholders: shareholders,
        authorizedSignatories: authorizedSignatories,
      };

      return this.kycBusinessService.submitBusinessKyc(userId, businessKycDto);
    }

    // Individual KYC - MATCH FRONTEND NAMES
    const individualKycDto: SubmitKycDto = {
      documentFrontUrl: files.idDocumentFront?.[0], // Frontend sends 'idDocumentFront'
      documentBackUrl: files.idDocumentBack?.[0], // Frontend sends 'idDocumentBack'
      selfieUrl: files.selfieVerification?.[0], // Frontend sends 'selfieVerification'
      proofOfAddressUrl: files.proofOfAddress?.[0], // Frontend sends 'proofOfAddress'
      firstName: formData.firstName,
      lastName: formData.lastName,
      middleName: formData.middleName,
      dateOfBirth: formData.dateOfBirth,
      nationality: formData.nationality,
      address: formData.address,
      city: formData.city,
      country: formData.country,
      idNumber: formData.idNumber,
      idType: formData.idType as DocumentType,
      idExpiryDate: formData.idExpiryDate,
    };

    return this.kycService.submitKyc(userId, individualKycDto);
  }

  /**
   * Get current user's KYC details
   * GET /kyc/details
   */
  @Get('details')
  @UseGuards(SessionAuthGuard)
  async getKycDetails(
    @Request() req: { user: { sub: string } },
    @CurrentUserId() userId: string,
  ) {
    const account = await this.usersService.findOne(req.user.sub);
    if (account.type === 'BUSINESS') {
      return this.kycBusinessService.getBusinessKycDetails(userId);
    }
    return this.kycService.getKycDetails(userId);
  }
}
