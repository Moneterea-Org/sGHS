import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuditLogsTabProps {
  auditLogs: Array<{
    id: string;
    description: string;
    ipAddress: string;
    location: string;
    timestamp: string;
    status: string;
  }>;
}

export function AuditLogsTab({ auditLogs }: AuditLogsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Logs</CardTitle>
        <CardDescription>System activity and user interactions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between p-3 rounded-lg border"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xs">🔍</span>
                </div>
                <div>
                  <div className="text-sm font-medium">{log.description}</div>
                  <div className="text-xs text-muted-foreground">
                    {log.ipAddress} • {log.location} •{" "}
                    {new Date(log.timestamp).toLocaleString("en-US")}
                  </div>
                </div>
              </div>
              <Badge
                className={
                  log.status === "success"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                }
              >
                {log.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
