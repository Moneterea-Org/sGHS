"use client";

import * as React from "react";

import { Plus, Users, Building2, Shield, AlertTriangle } from "lucide-react";
import { z } from "zod";

import { DataTable as DataTableNew } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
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

import { clientColumns } from "./columns";
import { clientSchema } from "./schema";
import { useClients } from "@/hooks/use-clients";
import { Client } from "./schema";

interface DataTableProps {
  initialData?: Client[];
}

export function DataTable({ initialData }: DataTableProps) {
  const { data: clientsData, isLoading, error } = useClients(initialData);
  
  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = React.useMemo(
    () => clientsData ?? initialData ?? [],
    [clientsData, initialData]
  );
  
  const data = currentData;
  const columns = clientColumns;

  // Filter data by client type
  // Note: Real API currently only returns "standard" clientType
  // These filters are kept for future expansion when other client types are added
  const individualClients = React.useMemo(
    () => data.filter(
      (client) => client.clientType === "individual" || client.clientType === "standard",
    ),
    [data]
  );
  const businessClients = React.useMemo(
    () => data.filter((client) => client.clientType === "business"),
    [data]
  );
  const financialInstitutionClients = React.useMemo(
    () => data.filter((client) => client.clientType === "financial_institution"),
    [data]
  );
  const merchantClients = React.useMemo(
    () => data.filter((client) => client.clientType === "merchant"),
    [data]
  );
  const governmentClients = React.useMemo(
    () => data.filter((client) => client.clientType === "government"),
    [data]
  );

  // Create table instances for each filtered dataset
  // IMPORTANT: All hooks must be called before any conditional returns
  const allTable = useDataTableInstance({
    data,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });
  const individualTable = useDataTableInstance({
    data: individualClients,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });
  const businessTable = useDataTableInstance({
    data: businessClients,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });
  const financialInstitutionTable = useDataTableInstance({
    data: financialInstitutionClients,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });
  const merchantTable = useDataTableInstance({
    data: merchantClients,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });
  const governmentTable = useDataTableInstance({
    data: governmentClients,
    columns,
    getRowId: (row) => row.id,
    initialColumnVisibility: {
      createdAt: false,
    },
  });

  // Calculate statistics
  const totalClients = data.length;
  const verifiedClients = data.filter(
    (client) => client.verificationStatus === "verified",
  ).length;
  const pendingClients = data.filter(
    (client) => client.verificationStatus === "pending",
  ).length;
  const suspendedClients = data.filter(
    (client) => client.accountStatus === "suspended",
  ).length;
  const highRiskClients = data.filter(
    (client) =>
      client.complianceInfo.riskLevel === "high" ||
      client.complianceInfo.riskLevel === "critical",
  ).length;

  // Show loading state only if we don't have initialData (after all hooks are called)
  if (isLoading && !initialData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading clients...</div>
      </div>
    );
  }

  // Show error state (after all hooks are called)
  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-destructive">
          Error loading clients: {error.message}
        </div>
      </div>
    );
  }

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
            <SelectItem value="all">All Clients</SelectItem>
            <SelectItem value="individual">Individual</SelectItem>
            <SelectItem value="business">Business</SelectItem>
            <SelectItem value="financial_institution">
              Financial Institution
            </SelectItem>
            <SelectItem value="merchant">Merchant</SelectItem>
            <SelectItem value="government">Government</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">
            All Clients <Badge variant="secondary">{totalClients}</Badge>
          </TabsTrigger>
          <TabsTrigger value="individual">
            <Users className="h-4 w-4 mr-2" />
            Individual{" "}
            <Badge variant="secondary">{individualClients.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="business">
            <Building2 className="h-4 w-4 mr-2" />
            Business <Badge variant="secondary">{businessClients.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="financial_institution">
            <Shield className="h-4 w-4 mr-2" />
            Financial Institution{" "}
            <Badge variant="secondary">
              {financialInstitutionClients.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="merchant">
            <Building2 className="h-4 w-4 mr-2" />
            Merchant <Badge variant="secondary">{merchantClients.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="government">
            <Shield className="h-4 w-4 mr-2" />
            Government{" "}
            <Badge variant="secondary">{governmentClients.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={allTable} />
          <Button variant="outline" size="sm">
            <Plus />
            <span className="hidden lg:inline">Add Client</span>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <div className="text-sm font-medium">Total Clients</div>
          </div>
          <div className="text-2xl font-bold">{totalClients}</div>
          <div className="text-xs text-muted-foreground">
            {verifiedClients} verified
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            <div className="text-sm font-medium">Pending Verification</div>
          </div>
          <div className="text-2xl font-bold">{pendingClients}</div>
          <div className="text-xs text-muted-foreground">Awaiting KYC</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-red-500" />
            <div className="text-sm font-medium">Suspended</div>
          </div>
          <div className="text-2xl font-bold">{suspendedClients}</div>
          <div className="text-xs text-muted-foreground">Account issues</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
            <div className="text-sm font-medium">High Risk</div>
          </div>
          <div className="text-2xl font-bold">{highRiskClients}</div>
          <div className="text-xs text-muted-foreground">
            Requires attention
          </div>
        </div>
      </div>

      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={allTable} columns={columns} />
        </div>
        <DataTablePagination table={allTable} />
      </TabsContent>

      <TabsContent
        value="individual"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={individualTable} columns={columns} />
        </div>
        <DataTablePagination table={individualTable} />
      </TabsContent>

      <TabsContent
        value="business"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={businessTable} columns={columns} />
        </div>
        <DataTablePagination table={businessTable} />
      </TabsContent>

      <TabsContent
        value="financial_institution"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={financialInstitutionTable} columns={columns} />
        </div>
        <DataTablePagination table={financialInstitutionTable} />
      </TabsContent>

      <TabsContent
        value="merchant"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={merchantTable} columns={columns} />
        </div>
        <DataTablePagination table={merchantTable} />
      </TabsContent>

      <TabsContent
        value="government"
        className="relative flex flex-col gap-4 overflow-auto"
      >
        <div className="overflow-hidden rounded-lg border">
          <DataTableNew table={governmentTable} columns={columns} />
        </div>
        <DataTablePagination table={governmentTable} />
      </TabsContent>
    </Tabs>
  );
}
