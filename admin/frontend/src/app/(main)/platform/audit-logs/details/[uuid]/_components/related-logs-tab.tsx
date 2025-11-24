"use client";

import { Activity, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const statusColors = {
  success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  warning:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

const severityColors = {
  low: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

interface RelatedLogsTabProps {
  relatedLogs: Array<{
    id: string;
    timestamp: string;
    action: string;
    description: string;
    status: string;
    severity: string;
  }>;
}

export function RelatedLogsTab({ relatedLogs }: RelatedLogsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Related Logs ({relatedLogs.length})
        </CardTitle>
        <CardDescription>
          Recent activities by the same user around this time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {relatedLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium capitalize">
                    {log.action.replace("_", " ")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {log.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString("en-US")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  className={`${statusColors[log.status as keyof typeof statusColors]} px-2 py-1`}
                >
                  {log.status}
                </Badge>
                <Badge
                  className={`${severityColors[log.severity as keyof typeof severityColors]} px-2 py-1`}
                >
                  {log.severity}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
