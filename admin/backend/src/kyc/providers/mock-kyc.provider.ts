import { Injectable } from '@nestjs/common';
import {
  KycProviderInterface,
  LivenessResult,
  VerificationStatus,
} from './kyc-provider.interface';
import { DocumentType } from '../../../prisma/generated';

// Define AddressVerificationResult type
type AddressVerificationResult = {
  success: boolean;
  data: {
    verified: boolean;
    confidence: number;
    formatted_address: string;
  };
};

// Define SanctionsCheckResult type
type SanctionsCheckResult = {
  passed: boolean;
  data: {
    matches: any[];
    clean: boolean;
    screened_at: string;
  };
};

@Injectable()
export class MockKycProvider implements KycProviderInterface {
  async verifyDocument(
    documentUrl: string,
    idType: DocumentType,
  ): Promise<any> {
    // Simulate API delay
    await this.delay(1000);

    // Mock successful verification
    return {
      success: true,
      verificationId: `mock-doc-${Date.now()}`,
      confidence: 0.95,
      extractedData: {
        documentType: idType,
        documentNumber: 'GHA-123456789-0',
        fullName: 'Kwame Mensah',
        dateOfBirth: '1990-05-15',
        expiryDate: '2028-12-31',
      },
    };
  }

  async verifyLiveness(
    selfieUrl: string,
    documentUrl: string,
  ): Promise<LivenessResult> {
    await this.delay(1000);

    console.log('Mock liveness check performed', { selfieUrl, documentUrl });

    return {
      success: true,
      isLive: true,
      matchScore: 0.92,
      confidence: 0.94,
    };
  }

  getVerificationStatus(verificationId: string): Promise<VerificationStatus> {
    console.log('Mock verification status check performed', { verificationId });
    return Promise.resolve({
      status: 'approved',
      reason: 'All checks passed',
    });
  }

  async checkSanctions(
    fullName: string,
    dateOfBirth: string,
    nationality: string,
  ): Promise<SanctionsCheckResult> {
    await this.delay(1500);

    console.log('Mock sanctions check performed', {
      fullName,
      dateOfBirth,
      nationality,
    });

    // Mock clean sanctions check
    return {
      passed: true,
      data: {
        matches: [],
        clean: true,
        screened_at: new Date().toISOString(),
      },
    };
  }

  async verifyAddress(
    address: string,
    city: string,
    country: string,
  ): Promise<AddressVerificationResult> {
    await this.delay(1000);

    return {
      success: true,
      data: {
        verified: true,
        confidence: 0.88,
        formatted_address: `${address}, ${city}, ${country}`,
      },
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
