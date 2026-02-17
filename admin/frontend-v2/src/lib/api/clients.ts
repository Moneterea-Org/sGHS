import { apiClient } from "./client";

export interface ClientListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  status?: string | null;
  clientType?: string | null;
  verificationStatus?: string | null;
  kycLevel?: string | null;
  country?: string | null;
  city?: string | null;
  address?: string | null;
  tokenDetails?: {
    balance?: string | null;
    lastTransaction?: string | null;
    transactionCount?: number | null;
  } | null;
  fiatDetails?: {
    balance?: string | null;
    lastTransaction?: string | null;
    transactionCount?: number | null;
  } | null;
  transactionLimits?: {
    singleMint?: number | null;
    dailyMint?: number | null;
    monthlyMint?: number | null;
    singleRedemption?: number | null;
    dailyRedemption?: number | null;
    monthlyRedemption?: number | null;
  } | null;
  complianceInfo?: {
    amlRiskScore?: number | null;
    riskLevel?: string | null;
    lastComplianceCheck?: string | null;
    flaggedTransactions?: number | null;
  } | null;
  accountStatus?: string | null;
  profileImage?: string | null;
  lastLogin?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: string | null;
}

export const clientsApi = {
  async getClients(): Promise<ClientListItem[]> {
    const response = await apiClient.get<ClientListItem[]>("/clients");
    return response.data;
  },
  async getClientDetails(clientId: string): Promise<ClientListItem> {
    const response = await apiClient.get<ClientListItem>(`/clients/${clientId}`);
    return response.data;
  },
  async activateClient(clientId: string): Promise<ClientListItem> {
    const response = await apiClient.patch<ClientListItem>(`/clients/${clientId}/activate`);
    return response.data;
  },
  async deactivateClient(clientId: string): Promise<void> {
    await apiClient.patch(`/clients/${clientId}/deactivate`);
  },
};
