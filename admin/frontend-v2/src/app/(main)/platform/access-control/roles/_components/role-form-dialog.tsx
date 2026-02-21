"use client";

import { useEffect, useMemo, useState } from "react";

import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateRole, useUpdateRole } from "@/hooks/use-role-actions";
import type { CreateRoleRequest, RoleSummary, UpdateRoleRequest } from "@/lib/api/roles";

const roleTypes = ["System", "Custom"] as const;
const roleStatuses = ["Active", "Pending", "Inactive"] as const;

interface RoleFormDialogProps {
  mode: "create" | "edit";
  role?: RoleSummary;
  trigger: React.ReactNode;
}

export function RoleFormDialog({ mode, role, trigger }: RoleFormDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = mode === "edit";
  const createRole = useCreateRole();
  const updateRole = useUpdateRole(role?.id ?? "");

  const initialState = useMemo(
    () => ({
      name: role?.name ?? "",
      description: role?.description ?? "",
      type: (role?.type as (typeof roleTypes)[number]) ?? "Custom",
      status: (role?.status as (typeof roleStatuses)[number]) ?? "Active",
    }),
    [role]
  );

  const [name, setName] = useState(initialState.name);
  const [description, setDescription] = useState(initialState.description);
  const [type, setType] = useState<(typeof roleTypes)[number]>(initialState.type);
  const [status, setStatus] = useState<(typeof roleStatuses)[number]>(initialState.status);

  useEffect(() => {
    if (!open) return;
    setName(initialState.name);
    setDescription(initialState.description);
    setType(initialState.type);
    setStatus(initialState.status);
  }, [initialState, open]);

  const isSubmitting = createRole.isPending || updateRole.isPending;
  const isSystemRole = role?.type?.toLowerCase() === "system";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;

    if (isEdit && role) {
      const payload: UpdateRoleRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        status,
      };
      updateRole.mutate(payload, {
        onSuccess: () => setOpen(false),
      });
      return;
    }

    const payload: CreateRoleRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      type,
      status,
    };
    createRole.mutate(payload, {
      onSuccess: () => setOpen(false),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit role" : "Create role"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update role metadata and status."
              : "Create a new role to organize access levels."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role-name">Role name</Label>
            <Input
              id="role-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Compliance Manager"
              required
              disabled={isSubmitting}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role-description">Description</Label>
            <Textarea
              id="role-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short description for this role"
              rows={3}
              disabled={isSubmitting}
            />
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="space-y-2 sm:flex-1 sm:min-w-0">
              <Label>Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as (typeof roleTypes)[number])} disabled={isSystemRole || isSubmitting}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {roleTypes.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:flex-1 sm:min-w-0">
              <Label>Status</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as (typeof roleStatuses)[number])} disabled={isSystemRole || isSubmitting}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {roleStatuses.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting || !name.trim()}>
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
