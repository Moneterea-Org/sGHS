"use client";

import { useQuery } from "@tanstack/react-query";

import {
  staffApi,
  type StaffActivityLog,
  type StaffAuditLog,
  type StaffDetail,
  type StaffDocument,
} from "@/lib/api/staff";
import { staffQueryKeys } from "@/hooks/use-staff-list";

export function useStaffDetails(staffId: string, options?: { enabled?: boolean }) {
  return useQuery<StaffDetail>({
    queryKey: staffQueryKeys.detail(staffId),
    queryFn: () => staffApi.getById(staffId),
    enabled: options?.enabled ?? Boolean(staffId),
    staleTime: 30 * 1000,
  });
}

export function useStaffDocuments(staffId: string, options?: { enabled?: boolean }) {
  return useQuery<StaffDocument[]>({
    queryKey: staffQueryKeys.documents(staffId),
    queryFn: () => staffApi.getDocuments(staffId),
    enabled: options?.enabled ?? Boolean(staffId),
    staleTime: 60 * 1000,
  });
}

export function useStaffAuditLogs(staffId: string, options?: { enabled?: boolean }) {
  return useQuery<StaffAuditLog[]>({
    queryKey: staffQueryKeys.auditLogs(staffId),
    queryFn: () => staffApi.getAuditLogs(staffId),
    enabled: options?.enabled ?? Boolean(staffId),
    staleTime: 60 * 1000,
  });
}

export function useStaffActivityLogs(staffId: string, options?: { enabled?: boolean }) {
  return useQuery<StaffActivityLog[]>({
    queryKey: staffQueryKeys.activityLogs(staffId),
    queryFn: () => staffApi.getActivityLogs(staffId),
    enabled: options?.enabled ?? Boolean(staffId),
    staleTime: 60 * 1000,
  });
}
