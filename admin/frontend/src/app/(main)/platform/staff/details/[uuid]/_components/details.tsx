"use client";

import * as React from "react";
import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStaffAuditLogs } from "@/hooks/use-auditlogs";
import { useAuth } from "@/hooks/use-auth";
import { useStaffActivityLogs } from "@/hooks/use-recent-activity-logs";
import { useStaffById } from "@/hooks/use-staff";
import { Staff } from "@/types/staff";
import { AuditLogPayload } from "@/types/auditlogs";

import { ActivityTab } from "./activity-tab";
import { AuditLogsTab } from "./audit-logs-tab";
import { DocumentsTab } from "./documents-tab";
import { HeaderCard } from "./header-card";
import { OverviewTab } from "./overview-tab";
import { SecurityTab } from "./security-tab";

interface StaffDetailsProps {
  uuid: string;
  initialStaffDetails?: Staff | null;
  initialAuditLogs?: AuditLogPayload[];
  initialActivityLogs?: any[];
}

export function StaffDetails({
  uuid,
  initialStaffDetails,
  initialAuditLogs,
  initialActivityLogs,
}: StaffDetailsProps) {
  const { staff } = useAuth();

  const { data, isLoading, isError, error } = useStaffById(
    uuid,
    initialStaffDetails ?? undefined
  );
  const { data: auditLogs } = useStaffAuditLogs(uuid, initialAuditLogs);
  const { data: activityLogs } = useStaffActivityLogs(
    uuid,
    initialActivityLogs
  );

  // Use data from query or fallback to initialData - ensures data is always available
  const currentStaffDetails = data ?? initialStaffDetails;
  
  // Map AuditLogPayload to the format expected by AuditLogsTab
  const currentAuditLogs = React.useMemo(() => {
    const logs = auditLogs ?? initialAuditLogs ?? [];
    return logs.map((log: any) => ({
      id: log.id,
      action: log.action,
      description: log.description,
      timestamp: log.timestamp,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent || "",
      status: log.status,
    }));
  }, [auditLogs, initialAuditLogs]);
  
  // Map activity logs to the format expected by ActivityTab
  const currentActivityLogs = React.useMemo(() => {
    const logs = activityLogs ?? initialActivityLogs ?? [];
    return logs.map((log: any) => ({
      id: log.id,
      type: log.type,
      description: log.description,
      timestamp: log.timestamp,
      icon: log.icon || "",
    }));
  }, [activityLogs, initialActivityLogs]);

  // Show loading state only if we don't have initialData
  if (isLoading && !initialStaffDetails) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Loading staff details...
          </p>
        </div>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
        <div className="text-center">
          <p className="text-muted-foreground">
            You must be logged in to view staff details.
          </p>
        </div>
      </div>
    );
  }

  if (isError && !currentStaffDetails) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error?.message || "Failed to load staff details. Please try again."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!currentStaffDetails) {
    return (
      <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
        <div className="text-center">
          <p className="text-muted-foreground">Staff member not found.</p>
        </div>
      </div>
    );
  }

  const { performanceMetrics, securityInfo } = currentStaffDetails;

  return (
    <div className="space-y-6">
      <HeaderCard
        staffDetails={currentStaffDetails}
        uuid={uuid}
        loginStaff={staff}
      />

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="audit-logs">Audit Logs</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <OverviewTab
            staffDetails={currentStaffDetails}
            performanceMetrics={performanceMetrics}
          />
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <DocumentsTab documents={[]} />
        </TabsContent>

        <TabsContent value="audit-logs" className="space-y-4">
          <AuditLogsTab auditLogs={currentAuditLogs} />
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <ActivityTab recentActivity={currentActivityLogs} />
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <SecurityTab securityInfo={securityInfo} staffId={uuid} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
