"use client";

import {
  User,
  Clock,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Monitor,
  Smartphone,
  Settings,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AuditLogDetailContext } from "@/types/auditlogs";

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

export function MainLogInfo({
  auditLog,
}: {
  auditLog: AuditLogDetailContext["auditLog"];
}) {
  const getDeviceIcon = (userAgent: string) => {
    if (
      userAgent.includes("Mobile") ??
      userAgent.includes("Android") ??
      userAgent.includes("iPhone")
    ) {
      return <Smartphone className="h-4 w-4" />;
    }
    return <Monitor className="h-4 w-4" />;
  };

  const getBrowserInfo = (userAgent: string) => {
    if (userAgent.includes("Chrome")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari")) return "Safari";
    if (userAgent.includes("Edge")) return "Edge";
    return "Unknown";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
              <User className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <CardTitle className="text-xl">{auditLog.userName}</CardTitle>
              <CardDescription>{auditLog.userEmail}</CardDescription>
              <div className="flex items-center gap-2 mt-2">
                <Badge
                  className={`${statusColors[auditLog.status as keyof typeof statusColors]} px-2 py-1`}
                >
                  {auditLog.status === "success" ? (
                    <CheckCircle className="h-3 w-3 mr-1" />
                  ) : auditLog.status === "failed" ? (
                    <XCircle className="h-3 w-3 mr-1" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 mr-1" />
                  )}
                  {auditLog.status.charAt(0).toUpperCase() +
                    auditLog.status.slice(1)}
                </Badge>
                <Badge
                  className={`${severityColors[auditLog.severity as keyof typeof severityColors]} px-2 py-1`}
                >
                  {auditLog.severity.charAt(0).toUpperCase() +
                    auditLog.severity.slice(1)}
                </Badge>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              {new Date(auditLog.timestamp).toLocaleString("en-US")}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Action Details */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Action Details
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Action:</span>
                <span className="text-sm font-medium capitalize">
                  {auditLog.action.replace("_", " ")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Description:
                </span>
                <span className="text-sm font-medium">
                  {auditLog.description}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Resource:</span>
                <span className="text-sm font-medium capitalize">
                  {auditLog.resource
                    ? auditLog.resource.replace("_", " ")
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Resource ID:
                </span>
                <span className="text-sm font-mono">
                  {auditLog.resourceId ?? "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Technical Details */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Technical Details
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  IP Address:
                </span>
                <span className="text-sm font-mono">{auditLog.ipAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Location:</span>
                <span className="text-sm font-medium">{auditLog.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Session ID:
                </span>
                <span className="text-sm font-mono">{auditLog.sessionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  Department:
                </span>
                <span className="text-sm font-medium capitalize">
                  {/* {auditLog.department.replace("_", " ")} */}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* User Agent Details */}
        <Separator />
        <div>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            {getDeviceIcon(auditLog.userAgent)}
            Device & Browser Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <span className="text-sm text-muted-foreground">Browser:</span>
              <p className="text-sm font-medium">
                {getBrowserInfo(auditLog.userAgent)}
              </p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">
                Device Type:
              </span>
              <p className="text-sm font-medium">
                {(auditLog.metadata as Record<string, string>).deviceType ??
                  "Desktop"}
              </p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">
                Operating System:
              </span>
              <p className="text-sm font-medium">
                {(auditLog.metadata as Record<string, string>).os ?? "Unknown"}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <span className="text-sm text-muted-foreground">User Agent:</span>
            <p className="text-xs font-mono bg-muted p-2 rounded mt-1 break-all">
              {auditLog.userAgent}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
