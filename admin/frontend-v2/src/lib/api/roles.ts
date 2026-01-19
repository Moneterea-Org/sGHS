import { apiClient } from "./client";

export interface RoleSummary {
  id: string;
  name: string;
  type: string;
  status: string;
}

export const rolesApi = {
  async getAll(): Promise<RoleSummary[]> {
    const response = await apiClient.get<RoleSummary[]>("/access/roles");
    return response.data;
  },
};
