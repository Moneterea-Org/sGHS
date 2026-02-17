"use client";

import { Activity, CheckCircle, AlertCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AuditLog {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
  status: string;
}

interface AuditLogsTabProps {
  auditLogs: AuditLog[];
}

export function AuditLogsTab({ auditLogs }: AuditLogsTabProps) {
  const auditStatusColors = {
    success:
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    warning:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Audit Logs ({auditLogs.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 p-3 border rounded-lg"
            >
              <div className="flex-shrink-0">
                {log.status === "success" ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm">{log.description}</h4>
                  <Badge
                    className={`${auditStatusColors[log.status as keyof typeof auditStatusColors]} px-2 py-1`}
                  >
                    {log.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {log.action} •{" "}
                  {new Date(log.timestamp).toLocaleString("en-US")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  IP: {log.ipAddress}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
