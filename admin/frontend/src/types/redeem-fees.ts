export interface CreateRedeemFeeRequest {
  processingFeeRate: number;
  minimumFee: number;
  maximumFee: number;
  notes?: string;
}

export interface RedeemFee {
  id: string;
  version: string;
  processingFeeRate: string;
  minimumFee: string;
  maximumFee: string;
  isActive: boolean;
  effectiveFrom: string;
  effectiveUntil: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  notes: string | null;
}

export interface CreateRedeemFeeResponse extends RedeemFee {}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

