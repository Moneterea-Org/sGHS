"use client";

import { Loader2, AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStaffAuditLogs } from "@/hooks/use-auditlogs";
import { useAuth } from "@/hooks/use-auth";
import { useStaffActivityLogs } from "@/hooks/use-recent-activity-logs";
import { useStaffById } from "@/hooks/use-staff";

import { ActivityTab } from "./activity-tab";
import { AuditLogsTab } from "./audit-logs-tab";
import { DocumentsTab } from "./documents-tab";
import { HeaderCard } from "./header-card";
import { OverviewTab } from "./overview-tab";
import { SecurityTab } from "./security-tab";

interface StaffDetailsProps {
  uuid: string;
}

export function StaffDetails({ uuid }: StaffDetailsProps) {
  const { staff } = useAuth();

  const { data, isLoading, isError, error } = useStaffById(uuid);
  const { data: auditLogs } = useStaffAuditLogs(uuid);
  const { data: activityLogs } = useStaffActivityLogs(uuid);

  if (isLoading) {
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

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error.message || "Failed to load staff details. Please try again."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
        <div className="text-center">
          <p className="text-muted-foreground">Staff member not found.</p>
        </div>
      </div>
    );
  }

  const { performanceMetrics, securityInfo } = data;

  return (
    <div className="space-y-6">
      <HeaderCard staffDetails={data} uuid={uuid} loginStaff={staff} />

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
            staffDetails={data}
            performanceMetrics={performanceMetrics}
          />
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <DocumentsTab documents={[]} />
        </TabsContent>

        <TabsContent value="audit-logs" className="space-y-4">
          <AuditLogsTab auditLogs={auditLogs} />
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <ActivityTab recentActivity={activityLogs} />
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <SecurityTab securityInfo={securityInfo} staffId={uuid} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
