import { apiClient } from "./client";

export interface FeeStructure {
  id: string;
  version: string;
  processingFeeRate: number | string; // e.g., 0.01 for 1% (may be string from API)
  minimumFee: number | string; // May be string from Prisma Decimal
  maximumFee: number | string; // May be string from Prisma Decimal
  isActive: boolean;
  effectiveFrom: string;
  effectiveUntil?: string | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  notes?: string | null;
}

export interface CreateFeeStructureRequest {
  processingFeeRate: number;
  minimumFee: number;
  maximumFee: number;
  notes?: string;
}

export const feeStructuresApi = {
  async getAll(): Promise<FeeStructure[]> {
    const response = await apiClient.get<FeeStructure[]>("/staff/redemptions/fees");
    return response.data;
  },

  async getById(id: string): Promise<FeeStructure> {
    const response = await apiClient.get<FeeStructure>(`/staff/redemptions/fees/${id}`);
    return response.data;
  },

  async create(data: CreateFeeStructureRequest): Promise<FeeStructure> {
    const response = await apiClient.post<FeeStructure>("/staff/redemptions/fees/create", data);
    return response.data;
  },
};

