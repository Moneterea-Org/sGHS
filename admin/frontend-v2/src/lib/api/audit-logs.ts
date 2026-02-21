import { apiClient } from "./client";

export type AuditLogStatus = "success" | "failed";
export type AuditLogSeverity = "low" | "medium" | "high";

export interface AuditLogEntry {
  id: string;
  staffId: string;
  action: string;
  description: string;
  resource: string | null;
  resourceId: string | null;
  ipAddress: string;
  userAgent: string | null;
  status: AuditLogStatus;
  metadata?: Record<string, unknown> | null;
  timestamp: string;
  userName: string;
  userEmail: string;
  department: string;
  severity: AuditLogSeverity;
  location: string;
  sessionId: string;
}

export const auditLogsApi = {
  async getAll(): Promise<AuditLogEntry[]> {
    const response = await apiClient.get<AuditLogEntry[]>("/audit-logs");
    return response.data;
  },
};
