"use client";

import * as React from "react";

import type { ColumnDef } from "@tanstack/react-table";
import { Filter } from "lucide-react";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { withDndColumn } from "@/components/data-table/table-utils";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllPermissions } from "@/hooks/access-control/use-permissions";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { PermissionResponseDto } from "@/types/access-control";

import { permissionColumns } from "./columns";

export function DataTable() {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [riskFilter, setRiskFilter] = React.useState("all");
  const [resourceFilter, setResourceFilter] = React.useState("all");
  const [activeTab, setActiveTab] = React.useState("all");

  const { data: initialData } = useAllPermissions();

  // Filter data based on search, filters, and active tab
  const filteredData = React.useMemo(() => {
    const safeInitialData = initialData ?? [];
    return safeInitialData.filter((permission) => {
      const matchesSearch =
        permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.description?.toLowerCase() ?? "").includes(
          searchTerm.toLowerCase(),
        ) ||
        permission.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.value.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || permission.status === statusFilter;
      const matchesRisk =
        riskFilter === "all" || permission.riskLevel === riskFilter;
      const matchesResource =
        resourceFilter === "all" || permission.resource === resourceFilter;

      // Tab-specific filtering
      let matchesTab = true;
      if (activeTab === "active") {
        matchesTab = permission.status === "Active";
      } else if (activeTab === "inactive") {
        matchesTab = permission.status === "Inactive";
      } else if (activeTab === "high-risk") {
        matchesTab = permission.riskLevel === "High";
      } else if (activeTab === "deprecated") {
        matchesTab = permission.status === "Deprecated";
      } else if (activeTab === "pending") {
        matchesTab = permission.status === "Pending";
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesRisk &&
        matchesResource &&
        matchesTab
      );
    });
  }, [
    initialData,
    searchTerm,
    statusFilter,
    riskFilter,
    resourceFilter,
    activeTab,
  ]);

  const columns = withDndColumn(
    permissionColumns as ColumnDef<PermissionResponseDto, unknown>[],
  );

  const table = useDataTableInstance({
    data: filteredData,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      lastUsed: false,
    },
  });

  const resources = Array.from(
    new Set((initialData ?? []).map((p) => p.resource)),
  );
  const activeCount = (initialData ?? []).filter(
    (p) => p.status === "Active",
  ).length;
  const inactiveCount = (initialData ?? []).filter(
    (p) => p.status === "Inactive",
  ).length;
  const highRiskCount = (initialData ?? []).filter(
    (p) => p.riskLevel === "High",
  ).length;
  const deprecatedCount = (initialData ?? []).filter(
    (p) => p.status === "Deprecated",
  ).length;

  // Loading state while fetching permissions
  if (!initialData) {
    return <div>Loading...</div>;
  }

  return (
    <Tabs
      defaultValue="all"
      value={activeTab}
      onValueChange={setActiveTab}
      className="w-full flex-col justify-start gap-6"
    >
      <div className="flex items-center justify-between">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select value={activeTab} onValueChange={setActiveTab}>
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Permissions</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="high-risk">High Risk</SelectItem>
            <SelectItem value="deprecated">Deprecated</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>

        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">
            All <Badge variant="secondary">{initialData.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="active">
            Active <Badge variant="secondary">{activeCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="inactive">
            Inactive <Badge variant="secondary">{inactiveCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="high-risk">
            High Risk <Badge variant="secondary">{highRiskCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="deprecated">
            Deprecated <Badge variant="secondary">{deprecatedCount}</Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 @4xl/main:flex-row @4xl/main:items-center">
        <div className="flex-1">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search permissions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32" size="sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Critical">Critical</SelectItem>
              <SelectItem value="Deprecated">Deprecated</SelectItem>
            </SelectContent>
          </Select>
          <Select value={riskFilter} onValueChange={setRiskFilter}>
            <SelectTrigger className="w-32" size="sm">
              <SelectValue placeholder="Risk" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Risk</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
          <Select value={resourceFilter} onValueChange={setResourceFilter}>
            <SelectTrigger className="w-40" size="sm">
              <SelectValue placeholder="Resource" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resources</SelectItem>
              {resources.map((resource) => (
                <SelectItem key={resource} value={resource}>
                  {resource?.replace("_", " ") || resource}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* All Tab */}
      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew dndEnabled table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>

      {/* Active Tab */}
      <TabsContent
        value="active"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew dndEnabled table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>

      {/* Inactive Tab */}
      <TabsContent
        value="inactive"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew dndEnabled table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>

      {/* High Risk Tab */}
      <TabsContent
        value="high-risk"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew dndEnabled table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>

      {/* Deprecated Tab */}
      <TabsContent
        value="deprecated"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew dndEnabled table={table} columns={columns} />
        </div>
        <DataTablePagination table={table} />
      </TabsContent>
    </Tabs>
  );
}
