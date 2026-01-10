import api from "@/lib/axios";
import { DashboardData } from "@/types/dashboard";

export const dashboardService = {
  /**
   * Get dashboard data (client-side)
   */
  getDashboardData: async (): Promise<DashboardData> => {
    const { data } = await api.get<DashboardData>("/dashboard");
    return data;
  },
};

