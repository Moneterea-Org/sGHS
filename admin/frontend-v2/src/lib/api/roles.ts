import { apiClient } from "./client";

export interface RoleSummary {
  id: string;
  name: string;
  type: string;
  status: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  type?: "System" | "Custom";
  status?: "Active" | "Pending" | "Inactive";
  permissionIds?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  type?: "System" | "Custom";
  status?: "Active" | "Pending" | "Inactive";
}

export const rolesApi = {
  async getAll(): Promise<RoleSummary[]> {
    const response = await apiClient.get<RoleSummary[]>("/access/roles");
    return response.data;
  },

  async create(payload: CreateRoleRequest): Promise<RoleSummary> {
    const response = await apiClient.post<RoleSummary>("/access/roles", payload);
    return response.data;
  },

  async update(roleId: string, payload: UpdateRoleRequest): Promise<RoleSummary> {
    const response = await apiClient.patch<RoleSummary>(`/access/roles/${roleId}`, payload);
    return response.data;
  },

  async remove(roleId: string): Promise<void> {
    await apiClient.delete(`/access/roles/${roleId}`);
  },
};
