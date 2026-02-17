"use client";

import * as React from "react";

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
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { useAllStaff } from "@/hooks/use-staff";
import { StaffListItem } from "@/types/staff";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

import { DataTablePagination } from "../../../../../components/data-table/data-table-pagination";
import { DataTableViewOptions } from "../../../../../components/data-table/data-table-view-options";

import { staffColumns } from "./columns";

// Lazy load heavy components
const DataTableNew = dynamic(
  () => import("../../../../../components/data-table/data-table").then((mod) => ({ default: mod.DataTable })),
  { ssr: false }
);

const InitiateStaffDialog = dynamic(
  () => import("./create-staff-dialog").then((mod) => ({ default: mod.default })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    ),
  }
);

export function DataTable({ data: initialData }: { data: StaffListItem[] }) {
  // Use the query hook for real-time updates
  const { data: queryData } = useAllStaff(initialData);

  // Use query data if available, otherwise fall back to initialData
  const currentData = React.useMemo(() => {
    return queryData ?? initialData ?? [];
  }, [queryData, initialData]);

  // Use currentData for the table, but maintain local state for drag-and-drop reordering
  const [data, setData] = React.useState(() => currentData);

  // Update local state when currentData changes (from server or React Query)
  React.useEffect(() => {
    setData(currentData);
  }, [currentData]);
  const columns = staffColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      lastLogin: false,
    },
  });

  const [isDialogOpen, setIsDialogOpen] = React.useState(false);

  const onTabChange = (value: string) => {
    const statusColumn = table.getColumn("status");
    if (!statusColumn) return;

    if (value === "all-staff" || value === "departments") {
      statusColumn.setFilterValue(undefined);
      return;
    }

    const filterValue =
      value === "active-staff" ? "active" : "pending_approval";
    statusColumn.setFilterValue(filterValue);
  };

  return (
    <Tabs
      defaultValue="all-staff"
      className="w-full flex-col justify-start gap-6"
      onValueChange={onTabChange}
    >
      <div className="flex items-center justify-between">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select defaultValue="all-staff" onValueChange={onTabChange}>
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all-staff">All Staff</SelectItem>
            <SelectItem value="active-staff">Active Staff</SelectItem>
            <SelectItem value="pending-approval">Pending Approval</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all-staff">All Staff</TabsTrigger>
          <TabsTrigger value="active-staff">
            Active Staff{" "}
            <Badge variant="secondary">
              {currentData.filter((staff) => staff.status === "active").length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="pending-approval">
            Pending{" "}
            <Badge variant="secondary">
              {
                currentData.filter((staff) => staff.status === "pending_approval")
                  .length
              }
            </Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          <InitiateStaffDialog
            isDialogOpen={isDialogOpen}
            setIsDialogOpen={setIsDialogOpen}
          />
        </div>
      </div>
      <TabsContent
        value="all-staff"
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
        value="active-staff"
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
        value="pending-approval"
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
    </Tabs>
  );
}
