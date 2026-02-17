"use client";

import { Table } from "@tanstack/react-table";
import { CheckCircle, XCircle } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuditLogPayload } from "@/types/auditlogs";

import { auditLogColumns } from "./columns";

interface FilterTabsProps {
  data: AuditLogPayload[] | undefined;
  table: Table<AuditLogPayload>;
  handleTabChange: (value: string) => void;
}

export function FilterTabs({ data, table, handleTabChange }: FilterTabsProps) {
  // Filter data based on status
  const successLogs = data?.filter((log) => log.status === "success");
  const failedLogs = data?.filter((log) => log.status === "failed");
  const criticalLogs = data?.filter((log) => log.severity === "high");

  // Filter data based on department
  const operationsLogs = data?.filter((log) => log.department === "operations");
  const complianceLogs = data?.filter((log) => log.department === "compliance");
  const financeLogs = data?.filter((log) => log.department === "finance");
  const technologyLogs = data?.filter((log) => log.department === "technology");
  const customerSupportLogs = data?.filter(
    (log) => log.department === "customer_support",
  );

  return (
    <Tabs defaultValue="all" onValueChange={handleTabChange}>
      <TabsList>
        <TabsTrigger value="all">
          All Logs
          <Badge variant="secondary" className="ml-2">
            {data?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="success">
          <CheckCircle className="h-4 w-4 mr-1" />
          Success
          <Badge variant="secondary" className="ml-2">
            {successLogs?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="failed">
          <XCircle className="h-4 w-4 mr-1" />
          Failed
          <Badge variant="destructive" className="ml-2">
            {failedLogs?.length}
          </Badge>
        </TabsTrigger>
      </TabsList>

      <TabsList className="mt-2">
        <TabsTrigger value="operations">
          Operations
          <Badge variant="outline" className="ml-2">
            {operationsLogs?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="compliance">
          Compliance
          <Badge variant="outline" className="ml-2">
            {complianceLogs?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="finance">
          Finance
          <Badge variant="outline" className="ml-2">
            {financeLogs?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="technology">
          Technology
          <Badge variant="outline" className="ml-2">
            {technologyLogs?.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="customer_support">
          Customer Support
          <Badge variant="outline" className="ml-2">
            {customerSupportLogs?.length}
          </Badge>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="success" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="failed" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="critical" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="operations" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="compliance" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="finance" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="technology" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>

      <TabsContent value="customer_support" className="space-y-4">
        <DataTable table={table} columns={auditLogColumns} />
      </TabsContent>
    </Tabs>
  );
}
