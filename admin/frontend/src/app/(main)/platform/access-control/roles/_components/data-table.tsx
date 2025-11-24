"use client";

import * as React from "react";

import { ColumnDef } from "@tanstack/react-table";
import { Shield, Users, Settings } from "lucide-react";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { withDndColumn } from "@/components/data-table/table-utils";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllRoles } from "@/hooks/access-control/use-roles";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { RoleResponseDto } from "@/types/access-control";

import { AddRoleDialog } from "./add-role-dialog";
import { roleColumns } from "./columns";

export function DataTable() {
  const { data: initialData } = useAllRoles();

  const [data, setData] = React.useState<RoleResponseDto[]>(
    () => initialData ?? []
  );

  React.useEffect(() => {
    if (initialData) {
      setData(initialData);
    }
  }, [initialData]);

  const handleDeleteRole = (roleId: string) => {
    setData((prev) => prev.filter((role) => role.id !== roleId));
  };

  const columns: ColumnDef<RoleResponseDto, unknown>[] = withDndColumn(
    roleColumns.map((col) =>
      col.id === "actions"
        ? {
            ...col,
            meta: {
              onDelete: handleDeleteRole,
            },
          }
        : col
    ) as ColumnDef<RoleResponseDto, unknown>[]
  );

  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
  });

  const handleRoleAdded = (newRole: RoleResponseDto) => {
    setData((prev) => [newRole, ...prev]);
  };

  // Filter data by status for tabs
  const activeRoles = data.filter((role) => role.status === "Active");
  const systemRoles = data.filter((role) => role.type === "System");
  const customRoles = data.filter((role) => role.type === "Custom");

  return (
    <Tabs defaultValue="all" className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select defaultValue="all">
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="active">Active Roles</SelectItem>
            <SelectItem value="system">System Roles</SelectItem>
            <SelectItem value="custom">Custom Roles</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">
            All Roles <Badge variant="secondary">{data.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="active">
            <Shield className="mr-2 h-4 w-4" />
            Active <Badge variant="secondary">{activeRoles.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="system">
            <Settings className="mr-2 h-4 w-4" />
            System <Badge variant="secondary">{systemRoles.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="custom">
            <Users className="mr-2 h-4 w-4" />
            Custom <Badge variant="secondary">{customRoles.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          <AddRoleDialog onRoleAdded={handleRoleAdded} />
        </div>
      </div>

      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={table}
            columns={columns}
            onReorder={setData}
          />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>

      <TabsContent
        value="active"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: activeRoles,
              columns,
              getRowId: (row, index) => row.id ?? index.toString(),
            })}
            columns={columns}
            onReorder={(newRoles) => {
              setData((prev) => {
                // All active IDs
                const activeIds = new Set(newRoles.map((r) => r.id));

                // Preserve other roles in their existing order
                const otherRoles = prev.filter((r) => !activeIds.has(r.id));

                // Merge: keep non-active roles in place, append reordered actives
                return [...otherRoles, ...newRoles];
              });
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: activeRoles,
            columns,
            getRowId: (row, index) => row.id ?? index.toString(),
          })}
        />
      </TabsContent>

      <TabsContent
        value="system"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: systemRoles,
              columns,
              getRowId: (row, index) => row.id ?? index.toString(),
            })}
            columns={columns}
            onReorder={(newRoles) => {
              const otherRoles = data.filter((role) => role.type !== "System");
              setData([...otherRoles, ...newRoles]);
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: systemRoles,
            columns,
            getRowId: (row, index) => row.id ?? index.toString(),
          })}
        />
      </TabsContent>

      <TabsContent
        value="custom"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: customRoles,
              columns,
              getRowId: (row, index) => row.id ?? index.toString(),
            })}
            columns={columns}
            onReorder={(newRoles) => {
              const otherRoles = data.filter((role) => role.type !== "Custom");
              setData([...otherRoles, ...newRoles]);
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: customRoles,
            columns,
            getRowId: (row, index) => row.id ?? index.toString(),
          })}
        />
      </TabsContent>
    </Tabs>
  );
}
