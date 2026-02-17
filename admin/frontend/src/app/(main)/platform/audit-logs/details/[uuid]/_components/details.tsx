"use client";

import Link from "next/link";

import { Download, ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDetailedAuditLog } from "@/hooks/use-auditlogs";

import { MainLogInfo } from "./main-log-info";
import { MetadataTab } from "./metadata-tab";
import { RelatedLogsTab } from "./related-logs-tab";
import { SecurityAnalysisTab } from "./security-analysis-tab";
import { SystemContextTab } from "./system-context-tab";
import { UserActivityTab } from "./user-activity-tab";

interface AuditLogDetailsProps {
  logId: string;
}

export function AuditLogDetails({ logId }: AuditLogDetailsProps) {
  // Fetch audit log details based on logId
  const { data } = useDetailedAuditLog(logId);

  if (!data) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/platform/audit-logs" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Audit Logs
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">
              Audit Log Details
            </h1>
            <p className="text-muted-foreground">
              Detailed information for log entry{" "}
              <span className="font-mono font-medium">{data.auditLog.id}</span>
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export Details
            </Button>
          </div>
        </div>
      </div>

      {/* Main Log Information */}
      <MainLogInfo auditLog={data.auditLog} />

      {/* Tabs */}
      <Tabs defaultValue="metadata" className="space-y-4">
        <TabsList>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
          <TabsTrigger value="related">Related Logs</TabsTrigger>
          <TabsTrigger value="user-activity">User Activity</TabsTrigger>
          <TabsTrigger value="security">Security Analysis</TabsTrigger>
          <TabsTrigger value="system">System Context</TabsTrigger>
        </TabsList>

        {/* Metadata Tab */}
        <TabsContent value="metadata" className="space-y-4">
          <MetadataTab metadata={data.auditLog.metadata} />
        </TabsContent>

        {/* Related Logs Tab */}
        <TabsContent value="related" className="space-y-4">
          <RelatedLogsTab relatedLogs={data.relatedLogs} />
        </TabsContent>

        {/* User Activity Tab */}
        <TabsContent value="user-activity" className="space-y-4">
          <UserActivityTab userActivity={data.userActivity} />
        </TabsContent>

        {/* Security Analysis Tab */}
        <TabsContent value="security" className="space-y-4">
          <SecurityAnalysisTab securityAnalysis={data.securityAnalysis} />
        </TabsContent>

        {/* System Context Tab */}
        <TabsContent value="system" className="space-y-4">
          <SystemContextTab systemContext={data.systemContext} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
