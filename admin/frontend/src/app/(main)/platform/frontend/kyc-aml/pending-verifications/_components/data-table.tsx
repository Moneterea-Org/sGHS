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
import { PendingVerification } from "./schema";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";

import { pendingVerificationColumns } from "./columns";

export function DataTable({
  data: initialData,
}: {
  data: PendingVerification[];
}) {
  // Ensure data is always an array - use initialData directly to prevent empty state flash
  const safeData = Array.isArray(initialData) ? initialData : [];
  const [data, setData] = React.useState<PendingVerification[]>(safeData);

  // Update data when initialData changes (from React Query)
  React.useEffect(() => {
    if (Array.isArray(initialData)) {
      setData(initialData);
    }
  }, [initialData]);
  const columns = pendingVerificationColumns;
  const table = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      submittedAt: false,
    },
  });

  const onTabChange = (value: string) => {
    const statusColumn = table.getColumn("status");
    if (!statusColumn) return;

    if (value === "all") {
      statusColumn.setFilterValue(undefined);
      return;
    }

    const filterValue = value === "pending" ? "PENDING" : "IN_PROGRESS";
    statusColumn.setFilterValue(filterValue);
  };

  return (
    <Tabs
      defaultValue="all"
      className="w-full flex-col justify-start gap-6"
      onValueChange={onTabChange}
    >
      <div className="flex items-center justify-between">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select defaultValue="all" onValueChange={onTabChange}>
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Verifications</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">
            All Verifications{" "}
            <Badge variant="secondary">{data.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending{" "}
            <Badge variant="secondary">
              {data.filter((v) => v.status === "PENDING").length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="in-progress">
            In Progress{" "}
            <Badge variant="secondary">
              {data.filter((v) => v.status === "IN_PROGRESS").length}
            </Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled={false}
            table={table}
            columns={columns}
            onReorder={setData}
          />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>
      <TabsContent
        value="pending"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled={false}
            table={table}
            columns={columns}
            onReorder={setData}
          />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>
      <TabsContent
        value="in-progress"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew
            dndEnabled={false}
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

