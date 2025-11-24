import api from "@/lib/axios";
import { AuditLogDetailContext, AuditLogPayload } from "@/types/auditlogs";

export const auditlogsService = {
  // Get staff member audit logs
  getAuditLogs: async (staffId: string) => {
    const { data } = await api.get(`/audit-logs/staff/${staffId}`);
    return data;
  },

  // Get all audit logs
  getAllAuditLogs: async (): Promise<AuditLogPayload[]> => {
    const { data } = await api.get(`/audit-logs`);
    return data;
  },

  // Get detailed audit log by ID
  getDetailedAuditLog: async (
    logId: string
  ): Promise<AuditLogDetailContext> => {
    const { data } = await api.get(`/audit-logs/${logId}`);
    return data;
  },
};
