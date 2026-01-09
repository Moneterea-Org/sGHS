import api from "@/lib/axios";
import { SecuritySettings, SecurityPolicy, UpdateSecurityPolicyDto } from "@/types/settings/security";

/**
 * Client-side service for security settings
 * Uses backend /auth-policy endpoints
 */
export const securitySettingsService = {
  /**
   * Get all security policies
   * Backend endpoint: GET /api/auth-policy
   */
  getSettings: async (): Promise<SecuritySettings> => {
    const response = await api.get<SecurityPolicy[]>("/auth-policy");
    const policies = response.data;

    // Find SUPER_ADMIN and NORMAL_STAFF policies
    const superAdmin = policies.find((p) => p.type === "SUPER_ADMIN");
    const normalStaff = policies.find((p) => p.type === "NORMAL_STAFF");

    if (!superAdmin || !normalStaff) {
      throw new Error("Security policies not found. Please ensure policies are initialized.");
    }

    return {
      superAdmin,
      normalStaff,
    };
  },

  /**
   * Get security policy by type
   * Backend endpoint: GET /api/auth-policy/:type
   */
  getPolicyByType: async (type: "super_admin" | "normal_staff"): Promise<SecurityPolicy> => {
    const response = await api.get<SecurityPolicy>(`/auth-policy/${type}`);
    return response.data;
  },

  /**
   * Update security policy by type
   * Backend endpoint: PATCH /api/auth-policy/:type
   */
  updatePolicy: async (
    type: "super_admin" | "normal_staff",
    data: UpdateSecurityPolicyDto
  ): Promise<SecurityPolicy> => {
    const response = await api.patch<SecurityPolicy>(`/auth-policy/${type}`, data);
    return response.data;
  },

  /**
   * Reset security policies to defaults
   * Backend endpoint: POST /api/auth-policy/reset
   */
  resetPolicies: async (): Promise<SecurityPolicy[]> => {
    const response = await api.post<SecurityPolicy[]>("/auth-policy/reset");
    return response.data;
  },
};
