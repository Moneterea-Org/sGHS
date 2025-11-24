import api from "@/lib/axios";
import { Client } from "@/app/(main)/platform/frontend/clients/_components/schema";
import {
  ClientDetails,
  ActivateClientResponse,
  SetCustomLimitsRequest,
  SetCustomLimitsResponse,
  TemporaryIncreaseLimitsRequest,
  TemporaryIncreaseLimitsResponse,
  ReduceLimitsForRiskRequest,
  ReduceLimitsForRiskResponse,
  ResetLimitsResponse,
} from "@/types/client-details";

export const clientsService = {
  // Get all clients
  getAll: async (): Promise<Client[]> => {
    const { data } = await api.get<Client[]>("/clients");
    return Array.isArray(data) ? data : [];
  },

  // Get client by ID
  getById: async (id: string): Promise<Client> => {
    const { data } = await api.get<Client>(`/clients/${id}`);
    return data;
  },

  // Get client details (full profile)
  getClientDetails: async (clientId: string): Promise<ClientDetails> => {
    const { data } = await api.get<ClientDetails>(`/clients/${clientId}`);
    return data;
  },

  // Activate client
  activateClient: async (clientId: string): Promise<ActivateClientResponse> => {
    const { data } = await api.patch<ActivateClientResponse>(
      `/clients/${clientId}/activate`
    );
    return data;
  },

  // Deactivate client
  deactivateClient: async (clientId: string): Promise<void> => {
    await api.patch(`/clients/${clientId}/deactivate`);
  },

  // Set custom limits
  setCustomLimits: async (
    userId: string,
    request: SetCustomLimitsRequest
  ): Promise<SetCustomLimitsResponse> => {
    const { data } = await api.post<SetCustomLimitsResponse>(
      `/staff/limits/users/${userId}/custom`,
      request
    );
    return data;
  },

  // Temporary increase limits
  temporaryIncreaseLimits: async (
    userId: string,
    request: TemporaryIncreaseLimitsRequest
  ): Promise<TemporaryIncreaseLimitsResponse> => {
    const { data } = await api.post<TemporaryIncreaseLimitsResponse>(
      `/staff/limits/users/${userId}/temporary-increase`,
      request
    );
    return data;
  },

  // Reduce limits for risk
  reduceLimitsForRisk: async (
    userId: string,
    request: ReduceLimitsForRiskRequest
  ): Promise<ReduceLimitsForRiskResponse> => {
    const { data } = await api.post<ReduceLimitsForRiskResponse>(
      `/staff/limits/users/${userId}/reduce-for-risk`,
      request
    );
    return data;
  },

  // Reset limits to tier defaults
  resetLimits: async (userId: string): Promise<ResetLimitsResponse> => {
    const { data } = await api.post<ResetLimitsResponse>(
      `/staff/limits/users/${userId}/reset`
    );
    return data;
  },
};

