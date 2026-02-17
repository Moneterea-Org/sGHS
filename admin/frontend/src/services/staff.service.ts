import api from "@/lib/axios";
import { Staff, UpdateStaffDto } from "@/types/staff";

export const staffService = {
  // Get all staff
  getAll: async (): Promise<Staff[]> => {
    const { data } = await api.get("/staff");
    return data;
  },

  // Get single staff with full details
  getById: async (id: string): Promise<Staff> => {
    const { data } = await api.get(`/staff/${id}`);
    return data as Staff;
  },

  // Update staff details by the logged-in staff member
  update: async (dto: UpdateStaffDto): Promise<Staff> => {
    const { data } = await api.patch(`/staff/update-self`, dto);
    return data;
  },

  // Update staff details by admin for any staff member
  updateByAdmin: async (
    staffId: string,
    dto: UpdateStaffDto
  ): Promise<Staff> => {
    const { data } = await api.patch(`/staff/${staffId}`, dto);
    return data;
  },

  // Deactivate staff member (admin action)
  deactivateStaffMember: async (staffId: string): Promise<void> => {
    await api.patch(`/staff/${staffId}/deactivate`);
  },

  // Activate staff member (admin action)
  activateStaffMember: async (staffId: string): Promise<void> => {
    await api.patch(`/staff/${staffId}/activate`);
  },

  // Get staff documents
  getDocuments: async (staffId: string) => {
    const { data } = await api.get(`/staff/${staffId}/documents`);
    return data;
  },

  updateProfileImage: async (file: File): Promise<Staff> => {
    const formData = new FormData();
    // Ensure the field name 'profileImage' exactly matches the backend's FileInterceptor
    formData.append("profileImage", file);

    const { data } = await api.patch(`/staff/profile-image`, formData, {
      // *** CRITICAL CONFIGURATION ***
      headers: {
        // 1. Tell Axios to not set a Content-Type, letting the browser do it
        "Content-Type": undefined,
        // 2. This is often recommended when using FormData with Axios
        Accept: "application/json",
      },
    });
    return data;
  },

  changePassword: async (dto: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> => {
    await api.patch(`/staff/password`, dto);
  },

  resetPassword: async (
    staffId: string,
    dto: { newPassword: string }
  ): Promise<void> => {
    await api.patch(`/staff/${staffId}/password-reset`, dto);
  },
};
