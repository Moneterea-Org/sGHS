import { apiClient } from "./client";

export type StaffStatus =
  | "active"
  | "inactive"
  | "suspended"
  | "pending_approval";

export interface StaffRoleSummary {
  id: string;
  name: string;
  type: string;
  status: string;
}

export interface StaffListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  status: StaffStatus;
  role?: StaffRoleSummary;
  profileImage?: string;
  lastLogin?: string;
  createdAt: string;
}

export interface StaffPermission {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  category?: string;
  riskLevel: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffRole {
  id: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  permissions: StaffPermission[];
}

export interface StaffDetail {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  address?: string;
  roleId: string;
  role?: StaffRole;
  status: StaffStatus;
  emergencyContact?: {
    name: string;
    relationship?: string;
    phone?: string;
  };
  employmentDetails: {
    employeeId?: string;
    hireDate?: string;
    salary?: number;
    contractType?: string;
    workLocation?: string;
  };
  profileImage?: string;
  bio?: string;
  securityInfo: {
    twoFactorEnabled: boolean;
    lastPasswordChange?: string;
    passwordExpiry?: string;
    failedLoginAttempts: number;
    accountLocked: boolean;
  };
  performanceMetrics: {
    totalLogins: number;
    averageSessionDuration?: string;
    tasksCompleted: number;
    complianceScore: number;
    lastPerformanceReview?: string;
    rating?: string;
  };
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StaffDocument {
  id: string;
  name: string;
  type: string;
  status: string;
  uploadDate: string;
  expiryDate?: string | null;
  fileSize?: string;
  fileType?: string;
  fileUrl?: string | null;
}

export interface StaffAuditLog {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  ipAddress: string;
  userAgent?: string | null;
  status: string;
  severity?: string;
}

export interface StaffActivityLog {
  id: string;
  staffId: string;
  type: string;
  description: string;
  timestamp: string;
  icon?: string | null;
}

export type AuditExportFormat = "csv" | "excel" | "pdf" | "json";

export interface UpdateStaffRequest {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  employeeId?: string;
  hireDate?: string;
  salary?: number;
  contractType?: string;
  workLocation?: string;
  bio?: string;
}

export interface UploadStaffDocumentRequest {
  file: File;
  name?: string;
  type: string;
  status: string;
  expiryDate?: string;
}

export const staffApi = {
  async getAll(): Promise<StaffListItem[]> {
    const response = await apiClient.get<StaffListItem[]>("/staff");
    return response.data;
  },

  async getById(staffId: string): Promise<StaffDetail> {
    const response = await apiClient.get<StaffDetail>(`/staff/${staffId}`);
    return response.data;
  },

  async getDocuments(staffId: string): Promise<StaffDocument[]> {
    const response = await apiClient.get<StaffDocument[]>(
      `/staff/${staffId}/documents`,
    );
    return response.data;
  },

  async getAuditLogs(staffId: string): Promise<StaffAuditLog[]> {
    const response = await apiClient.get<StaffAuditLog[]>(
      `/audit-logs/staff/${staffId}`,
    );
    return response.data;
  },

  async getActivityLogs(staffId: string): Promise<StaffActivityLog[]> {
    const response = await apiClient.get<StaffActivityLog[]>(
      `/audit-logs/staff/${staffId}/activity-logs`,
    );
    return response.data;
  },

  async update(staffId: string, payload: UpdateStaffRequest): Promise<StaffDetail> {
    const response = await apiClient.patch<StaffDetail>(`/staff/${staffId}`, payload);
    return response.data;
  },

  async updateProfileImage(staffId: string, file: File): Promise<StaffDetail> {
    const formData = new FormData();
    formData.append("profileImage", file);
    const response = await apiClient.patch<StaffDetail>(`/staff/${staffId}/profile-image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async uploadDocument(
    staffId: string,
    payload: UploadStaffDocumentRequest,
  ): Promise<StaffDocument> {
    const formData = new FormData();
    formData.append("document", payload.file);
    if (payload.name) formData.append("name", payload.name);
    formData.append("type", payload.type);
    formData.append("status", payload.status);
    if (payload.expiryDate) formData.append("expiryDate", payload.expiryDate);

    const response = await apiClient.post<StaffDocument>(`/staff/${staffId}/documents`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async exportAuditLogs(
    staffId: string,
    format: AuditExportFormat = "excel",
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get(`/audit-logs/${staffId}/export`, {
      params: { format },
      responseType: "blob",
    });
    const disposition = response.headers?.["content-disposition"] as string | undefined;
    const filenameMatch = disposition?.match(/filename="(.+?)"/);
    const fallbackName = `audit-logs-${staffId}.${format === "excel" ? "xlsx" : format}`;
    return {
      blob: response.data as Blob,
      filename: filenameMatch?.[1] ?? fallbackName,
    };
  },

  async activate(staffId: string): Promise<void> {
    await apiClient.patch(`/staff/${staffId}/activate`);
  },

  async deactivate(staffId: string): Promise<void> {
    await apiClient.patch(`/staff/${staffId}/deactivate`);
  },
};
