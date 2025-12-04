"use client";

import { useState, useEffect, useCallback } from "react";

import {
  Download,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  FileJson,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAllStaffAuditLogs } from "@/hooks/use-auditlogs";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { AuditLogPayload } from "@/types/auditlogs";

import { auditLogColumns } from "./columns";
import { FilterTabs } from "./filter-tabs";
import { Filters } from "./filters";
import { SummaryCards } from "./summary-cards";

type ExportFormat = "excel" | "pdf" | "json";

interface ExportOption {
  label: string;
  value: ExportFormat;
  icon: React.ElementType;
  description: string;
  extension: string;
}

const EXPORT_FORMATS: ExportOption[] = [
  {
    label: "Excel",
    value: "excel",
    icon: FileSpreadsheet,
    description: "Best for data analysis and spreadsheets",
    extension: "xlsx",
  },
  {
    label: "PDF",
    value: "pdf",
    icon: FileText,
    description: "Best for reports and printing",
    extension: "pdf",
  },
  {
    label: "JSON",
    value: "json",
    icon: FileJson,
    description: "Best for developers and integrations",
    extension: "json",
  },
];

interface AuditLogsDataTableProps {
  initialData?: AuditLogPayload[];
}

export function AuditLogsDataTable({ initialData }: AuditLogsDataTableProps) {
  const { data, refetch, isLoading } = useAllStaffAuditLogs(initialData) as {
    data: AuditLogPayload[] | undefined;
    refetch: () => void;
    isLoading: boolean;
  };

  // Use data from query or fallback to initialData - ensures data is always available
  const currentData = data ?? initialData ?? [];

  // Initialize filteredData with currentData to prevent empty state flash
  const [filteredData, setFilteredData] = useState<AuditLogPayload[]>(currentData);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);

  const table = useDataTableInstance({
    data: filteredData,
    columns: auditLogColumns,
    getRowId: (row) => row.id,
    initialColumnVisibility: { description: false, ipAddress: false, resource: false },
  });

  useEffect(() => {
    // Use currentData which already handles data ?? initialData
    if (!currentData || currentData.length === 0) {
      setFilteredData([]);
      return;
    }

    let filtered = [...currentData];

    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.description.toLowerCase().includes(lowerSearchTerm) ||
          log.action.toLowerCase().includes(lowerSearchTerm) ||
          (log.resource?.toLowerCase().includes(lowerSearchTerm) ?? false) ||
          log.ipAddress.toLowerCase().includes(lowerSearchTerm)
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((log) => log.status === statusFilter);
    }

    if (severityFilter !== "all") {
      filtered = filtered.filter((log) => log.severity === severityFilter);
    }

    if (dateFrom) {
      const dateFromObj = new Date(dateFrom);
      filtered = filtered.filter(
        (log) => new Date(log.timestamp) >= dateFromObj
      );
    }
    if (dateTo) {
      const dateToObj = new Date(dateTo);
      filtered = filtered.filter((log) => new Date(log.timestamp) <= dateToObj);
    }

    setFilteredData(filtered);
  }, [currentData, searchTerm, statusFilter, severityFilter, dateFrom, dateTo]);

  const handleTabChange = useCallback((value: string) => {
    setStatusFilter("all");
    setSeverityFilter("all");

    switch (value) {
      case "all":
        break;
      case "success":
      case "failed":
        setStatusFilter(value);
        break;
      case "critical":
        setSeverityFilter("critical");
        break;
      case "operations":
      case "compliance":
      case "finance":
      case "technology":
      case "customer_support":
        break;
    }
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchTerm("");
    setStatusFilter("all");
    setSeverityFilter("all");
    setDateFrom("");
    setDateTo("");
  }, []);

  const handleExport = async (format: ExportFormat): Promise<void> => {
    if (!currentData || currentData.length === 0) {
      toast.error("No data available to export");
      return;
    }

    setExportingFormat(format);

    try {
      const token = localStorage.getItem("accessToken");
      const exportUrl = `${process.env.NEXT_PUBLIC_API_URL}/audit-logs/export/all?format=${format}`;

      const response = await fetch(exportUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message ?? "Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const timestamp = new Date().toISOString().split("T")[0];
      const extension = EXPORT_FORMATS.find((f) => f.value === format)?.extension ?? format;
      a.download = `audit-logs-${timestamp}.${extension}`;

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(
        `Audit logs exported successfully as ${format.toUpperCase()}`,
      );
      setIsExportDialogOpen(false);
    } catch (error) {
      console.error("Export error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to export audit logs"
      );
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground">
            Monitor all system activities and user interactions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={isLoading || !currentData || currentData.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export All
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Export Audit Logs</DialogTitle>
                <DialogDescription>
                  Choose a format to export {currentData?.length ?? 0} audit log entries
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 py-4">
                {EXPORT_FORMATS.map((format) => {
                  const Icon = format.icon;
                  const isExporting = exportingFormat === format.value;

                  return (
                    <button
                      key={format.value}
                      onClick={() => handleExport(format.value)}
                      disabled={isExporting || exportingFormat !== null}
                      className="w-full flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-accent hover:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed text-left"
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {isExporting ? (
                          <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        ) : (
                          <Icon className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{format.label}</p>
                          <span className="text-xs text-muted-foreground">
                            (.{format.extension})
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {format.description}
                        </p>
                      </div>
                      {isExporting && (
                        <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-2 p-3 bg-muted rounded-md text-sm">
                <div className="text-muted-foreground mt-0.5">ℹ️</div>
                <p className="text-muted-foreground">
                  The export will include all {currentData?.length ?? 0} records with
                  complete metadata and filtering information.
                </p>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            variant="outline"
            size="sm"
            onClick={clearAllFilters}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Clear Filters
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {isLoading ? "Refreshing..." : "Refresh Data"}
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Filters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        severityFilter={severityFilter}
        setSeverityFilter={setSeverityFilter}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        clearAllFilters={clearAllFilters}
      />

      {/* Summary Cards */}
      <SummaryCards data={currentData} />

      {/* Filter Tabs */}
      <FilterTabs data={currentData} table={table} handleTabChange={handleTabChange} />
    </div>
  );
}