"use client";

import * as React from "react";

import { Plus, Shield, Users, Key } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { AccessControlItem } from "@/types/access-control";

import { DataTable as DataTableNew } from "../../../../../../components/data-table/data-table";
import { DataTablePagination } from "../../../../../../components/data-table/data-table-pagination";
import { DataTableViewOptions } from "../../../../../../components/data-table/data-table-view-options";
import { withDndColumn } from "../../../../../../components/data-table/table-utils";

import { accessControlColumns } from "./columns";

export function DataTable({
  data: initialData,
}: {
  data: AccessControlItem[]; // Use AccessControlItem directly
}) {
  const [data, setData] = React.useState(() => initialData);

  // Sync with external data changes
  React.useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const columns = withDndColumn(accessControlColumns);
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
  });

  // Filter data by type for tabs
  const roles = data.filter((item) => item.type === "Role");
  const permissions = data.filter((item) => item.type === "Permission");
  const userAssignments = data.filter(
    (item) => item.type === "User Assignment"
  );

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
            <SelectItem value="all">All Access Control</SelectItem>
            <SelectItem value="roles">Roles</SelectItem>
            <SelectItem value="permissions">Permissions</SelectItem>
            <SelectItem value="assignments">User Assignments</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">
            All Access Control <Badge variant="secondary">{data.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="roles">
            <Shield className="mr-2 h-4 w-4" />
            Roles <Badge variant="secondary">{roles.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="permissions">
            <Key className="mr-2 h-4 w-4" />
            Permissions <Badge variant="secondary">{permissions.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="assignments">
            <Users className="mr-2 h-4 w-4" />
            User Assignments{" "}
            <Badge variant="secondary">{userAssignments.length}</Badge>
          </TabsTrigger>
        </TabsList>
        {/* <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          <Button variant="outline" size="sm">
            <Plus />
            <span className="hidden lg:inline">Add Role</span>
          </Button>
        </div> */}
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
        value="roles"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: roles,
              columns,
              getRowId: (row) => row.id,
            })}
            columns={columns}
            onReorder={(newRoles) => {
              const otherItems = data.filter((item) => item.type !== "Role");
              setData([...otherItems, ...newRoles]);
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: roles,
            columns,
            getRowId: (row) => row.id,
          })}
        />
      </TabsContent>

      <TabsContent
        value="permissions"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: permissions,
              columns,
              getRowId: (row) => row.id,
            })}
            columns={columns}
            onReorder={(newPermissions) => {
              const otherItems = data.filter(
                (item) => item.type !== "Permission"
              );
              setData([...otherItems, ...newPermissions]);
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: permissions,
            columns,
            getRowId: (row) => row.id,
          })}
        />
      </TabsContent>

      <TabsContent
        value="assignments"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled
            table={useDataTableInstance({
              data: userAssignments,
              columns,
              getRowId: (row) => row.id,
            })}
            columns={columns}
            onReorder={(newAssignments) => {
              const otherItems = data.filter(
                (item) => item.type !== "User Assignment"
              );
              setData([...otherItems, ...newAssignments]);
            }}
          />
        </div>
        <DataTablePagination
          table={useDataTableInstance({
            data: userAssignments,
            columns,
            getRowId: (row) => row.id,
          })}
        />
      </TabsContent>
    </Tabs>
  );
}
