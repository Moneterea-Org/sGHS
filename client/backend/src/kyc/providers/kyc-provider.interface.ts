export interface KycProviderInterface {
  checkSanctions(
    arg0: string,
    dateOfBirth: string,
    nationality: string,
  ): unknown;
  verifyAddress(address: string, city: string, country: string): unknown;
  // Verify ID document
  verifyDocument(
    documentUrl: string,
    idType: string,
  ): Promise<KycVerificationResult>;

  // Verify with liveness check (selfie)
  verifyLiveness(
    selfieUrl: string,
    documentUrl: string,
  ): Promise<LivenessResult>;

  // Get verification status
  getVerificationStatus(verificationId: string): Promise<VerificationStatus>;
}

export interface KycVerificationResult {
  success: boolean;
  verificationId?: string;
  confidence?: number;
  extractedData?: {
    firstName?: string;
    lastName?: string;
    idNumber?: string;
    dateOfBirth?: string;
  };
  idType?: DocumentType;
  errors?: string[];
}

export interface LivenessResult {
  confidence: number;
  success: boolean;
  isLive: boolean;
  matchScore?: number;
  errors?: string[];
}

export interface VerificationStatus {
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
}
