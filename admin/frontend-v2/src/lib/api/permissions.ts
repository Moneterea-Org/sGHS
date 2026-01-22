import { apiClient } from "./client";

export type PermissionStatus = "Active" | "Inactive" | "Deprecated";
export type PermissionRiskLevel = "Low" | "Medium" | "High";

export interface PermissionSummary {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  category: string;
  riskLevel: PermissionRiskLevel;
  status: PermissionStatus;
  assignedRoleCount: number;
  usageCount: number;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
}

export const permissionsApi = {
  async getAll(): Promise<PermissionSummary[]> {
    const response = await apiClient.get<PermissionSummary[]>("/access/permissions");
    return response.data;
  },

  async activate(permissionId: string): Promise<PermissionSummary> {
    const response = await apiClient.patch<PermissionSummary>(
      `/access/permissions/${permissionId}/activate`,
    );
    return response.data;
  },

  async deactivate(permissionId: string): Promise<PermissionSummary> {
    const response = await apiClient.patch<PermissionSummary>(
      `/access/permissions/${permissionId}/deactivate`,
    );
    return response.data;
  },
};
