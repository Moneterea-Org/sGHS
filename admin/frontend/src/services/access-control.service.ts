import api from "@/lib/axios";
import {
  AssignRoleToStaffDto,
  BulkAssignRoleDto,
  BulkAssignResult,
  CreateRoleDto,
  PermissionResponseDto,
  RoleResponseDto,
  StaffByRoleResponseDto,
  UpdateRoleDto,
  UpdateRolePermissionsDto,
} from "@/types/access-control";

const BASE_URL = "/access";

const getAllPermissions = async (): Promise<PermissionResponseDto[]> => {
  const { data } = await api.get(`${BASE_URL}/permissions`);
  return data;
};

const getPermissionById = async (
  id: string
): Promise<PermissionResponseDto> => {
  const { data } = await api.get(`${BASE_URL}/permissions/${id}`);
  return data;
};

const deactivatePermission = async (id: string): Promise<void> => {
  await api.patch(`${BASE_URL}/permissions/${id}/deactivate`);
};

const activatePermission = async (
  id: string
): Promise<PermissionResponseDto> => {
  const { data } = await api.patch(`${BASE_URL}/permissions/${id}/activate`);
  return data;
};

const getAllRoles = async (): Promise<RoleResponseDto[]> => {
  const { data } = await api.get(`${BASE_URL}/roles`);
  return data;
};

const getRoleById = async (id: string): Promise<RoleResponseDto> => {
  const { data } = await api.get(`${BASE_URL}/roles/${id}`);
  return data;
};

const createRole = async (dto: CreateRoleDto): Promise<RoleResponseDto> => {
  const { data } = await api.post(`${BASE_URL}/roles`, dto);
  return data;
};

const updateRole = async (
  id: string,
  dto: UpdateRoleDto
): Promise<RoleResponseDto> => {
  const { data } = await api.patch(`${BASE_URL}/roles/${id}`, dto);
  return data;
};

const deleteRole = async (id: string): Promise<void> => {
  await api.delete(`${BASE_URL}/roles/${id}`);
};

const updateRolePermissions = async (
  roleId: string,
  dto: UpdateRolePermissionsDto
): Promise<RoleResponseDto> => {
  const { data } = await api.patch(
    `${BASE_URL}/roles/${roleId}/permissions`,
    dto
  );
  return data;
};

const assignRoleToStaff = async (
  staffId: string,
  dto: AssignRoleToStaffDto
): Promise<void> => {
  await api.patch(`${BASE_URL}/staff/${staffId}/role`, dto);
};

const getStaffByRole = async (
  roleId: string
): Promise<StaffByRoleResponseDto> => {
  const { data } = await api.get(`${BASE_URL}/roles/${roleId}/staff`);
  return data;
};

// Bulk assign role to multiple staff
const bulkAssignRole = async (
  dto: BulkAssignRoleDto
): Promise<BulkAssignResult> => {
  const { data } = await api.post(`${BASE_URL}/roles/bulk-assign`, dto);
  return data;
};

export const accessControlService = {
  // Permissions
  getAllPermissions,
  getPermissionById,
  deactivatePermission,
  activatePermission,

  // Roles
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  updateRolePermissions,

  // Role Assignments
  assignRoleToStaff,
  getStaffByRole,
  bulkAssignRole,
};
