import { Injectable, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  KycProviderInterface,
  KycVerificationResult,
  LivenessResult,
  VerificationStatus,
} from './kyc-provider.interface';

@Injectable()
export class ExternalKycProvider implements KycProviderInterface {
  private readonly apiUrl = null;
  private readonly apiKey: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get('DOJAH_API_KEY') || '';
  }

  async verifyDocument(
    documentUrl: string,
    idType: string,
  ): Promise<KycVerificationResult> {
    try {
      const response = await axios.post<{
        success?: boolean;
        verification_id?: string;
        confidence?: number;
        data?: any;
      }>(
        `${this.apiUrl}/kyc/ghana/id`,
        {
          id_number: documentUrl, // or extracted ID number
          id_type: idType,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return {
        success: response.data?.success ?? false,
        verificationId: response.data?.verification_id ?? '',
        confidence: response.data?.confidence ?? 0,
        extractedData: (response.data?.data as Record<string, unknown>) ?? {},
      };
    } catch (error) {
      console.error('Verification failed:', error);
      throw new HttpException('Verification failed', 500);
    }
  }

  async verifyLiveness(
    selfieUrl: string,
    documentUrl: string,
  ): Promise<LivenessResult> {
    try {
      const response = await axios.post<{
        success: boolean;
        is_live: boolean;
        match_score: number;
        confidence?: number;
      }>(
        `${this.apiUrl}/kyc/liveness`,
        {
          selfie_url: selfieUrl,
          document_url: documentUrl,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      return {
        success: response.data.success,
        isLive: response.data.is_live,
        matchScore: response.data.match_score,
        confidence:
          typeof response.data.confidence === 'number'
            ? response.data.confidence
            : 0,
      };
    } catch {
      throw new HttpException('Liveness check failed', 500);
    }
  }

  async getVerificationStatus(
    verificationId: string,
  ): Promise<VerificationStatus> {
    interface StatusResponse {
      status: string;
      reason?: string;
    }
    const response = await axios.get<StatusResponse>(
      `${this.apiUrl}/kyc/status/${verificationId}`,
      {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      },
    );

    // Ensure status is one of the allowed values
    const allowedStatuses = ['pending', 'approved', 'rejected'] as const;
    const statusStr = response.data.status;
    const status = allowedStatuses.includes(
      statusStr as (typeof allowedStatuses)[number],
    )
      ? (statusStr as VerificationStatus['status'])
      : 'pending'; // or handle as needed

    return {
      status,
      reason: response.data.reason ?? '',
    };
  }

  async checkSanctions(
    fullName: string,
    dateOfBirth: string,
    nationality: string,
  ): Promise<{ passed: boolean; data?: any }> {
    try {
      const response = await axios.post(
        `${this.apiUrl}/kyc/aml/check`,
        {
          full_name: fullName,
          date_of_birth: dateOfBirth, // Format: YYYY-MM-DD
          nationality: nationality,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      //  returns clean: true if no sanctions/PEP found
      const data = response.data as { clean?: boolean; matches?: any[] };
      return {
        passed:
          data.clean === true ||
          (Array.isArray(data.matches) && data.matches.length === 0),
        data: response.data as Record<string, unknown>,
      };
    } catch (error) {
      console.error('Sanctions screening error:', error);
      // If API fails, we should not pass the check for security
      return { passed: false };
    }
  }

  async verifyAddress(
    address: string,
    city: string,
    country: string,
  ): Promise<{ success: boolean; data?: any }> {
    try {
      interface AddressVerifyResponse {
        success?: boolean;
        verified?: boolean;
        [key: string]: unknown;
      }
      const response = await axios.post<AddressVerifyResponse>(
        `${this.apiUrl}/kyc/address/verify`,
        {
          address: address,
          city: city,
          country: country,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const { success, verified } = response.data;

      return {
        success: Boolean(success) || verified === true,
        data: response.data,
      };
    } catch (error) {
      console.error('Address verification error:', error);
      // For address verification, we can be more lenient
      // Return success but log the error for manual review
      let errorMessage = 'Unknown error';
      if (error && typeof error === 'object' && 'message' in error) {
        errorMessage =
          (error as { message?: string }).message ?? 'Unknown error';
      }
      return {
        success: true, // Allow to proceed but flag for manual review
        data: { manual_review_required: true, error: errorMessage },
      };
    }
  }
}
