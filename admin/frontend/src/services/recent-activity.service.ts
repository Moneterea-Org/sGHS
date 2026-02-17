import api from "@/lib/axios";

export const recentActivityService = {
  // Get activity logs for a staff member
  getActivityLogs: async (staffId: string) => {
    const { data } = await api.get(
      `/audit-logs/staff/${staffId}/activity-logs`
    );
    return data;
  },
};
