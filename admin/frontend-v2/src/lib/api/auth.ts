import { apiClient } from "./client";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface StaffRoleSummary {
  id?: string;
  name?: string;
  type?: string;
  status?: string;
}

export interface StaffLoginPayload {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  role?: StaffRoleSummary | string;
  permissions?: string[];
  profileImage?: string | null;
}

export interface LoginSuccessResponse {
  staff: StaffLoginPayload;
}

export interface MfaRequiredResponse {
  status: "MFA_REQUIRED";
  message: string;
  tempToken: string;
}

export interface MfaSetupRequiredResponse {
  status: "MFA_SETUP_REQUIRED";
  message: string;
}

export type LoginResponse = LoginSuccessResponse | MfaRequiredResponse | MfaSetupRequiredResponse;

export interface ValidateSessionResponse {
  id: string;
  email: string;
  fullName?: string | null;
  role: string;
  roleType: string;
}

export interface VerifyStaffTokenResponse {
  message: string;
  email: string;
  roleName: string;
  roleId: string;
  token: string;
}

export interface CreateStaffRequest {
  token: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  email: string;
  roleId: string;
  password: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  employeeId?: string;
  bio?: string;
}

export interface InitiateStaffRequest {
  email: string;
  roleId: string;
}

export interface InitiateStaffResponse {
  message?: string;
}

export interface StaffUser {
  id: string;
  email: string;
  fullName?: string | null;
  role?: string;
  roleType?: string;
  profileImage?: string | null;
}

const buildFullName = (firstName?: string, middleName?: string | null, lastName?: string) => {
  const fullName = [firstName, middleName, lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || null;
};

const extractRoleName = (role?: StaffRoleSummary | string) => {
  if (!role) return undefined;
  if (typeof role === "string") return role;
  return role.name;
};

const extractRoleType = (role?: StaffRoleSummary | string) => {
  if (!role || typeof role === "string") return undefined;
  return role.type;
};

export const normalizeStaffUser = (staff: StaffLoginPayload): StaffUser => ({
  id: staff.id,
  email: staff.email,
  fullName: buildFullName(staff.firstName, staff.middleName, staff.lastName),
  role: extractRoleName(staff.role),
  roleType: extractRoleType(staff.role),
  profileImage: staff.profileImage ?? null,
});

export const authApi = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await apiClient.post("/auth/login", data);
    return response.data;
  },

  async validateSession(): Promise<ValidateSessionResponse> {
    const response = await apiClient.get<ValidateSessionResponse>("/auth/validate");
    const data = response.data;
    return {
      ...data,
      fullName: data.fullName ?? undefined,
    };
  },

  async verifyStaffToken(token: string): Promise<VerifyStaffTokenResponse> {
    const response = await apiClient.post<VerifyStaffTokenResponse>("/auth/verify-token", { token });
    return response.data;
  },

  async createStaff(payload: CreateStaffRequest) {
    const response = await apiClient.post("/auth/create", payload);
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },

  async initiateStaff(data: InitiateStaffRequest): Promise<InitiateStaffResponse> {
    const response = await apiClient.post<InitiateStaffResponse>("/auth/initiate", data);
    return response.data;
  },
};
