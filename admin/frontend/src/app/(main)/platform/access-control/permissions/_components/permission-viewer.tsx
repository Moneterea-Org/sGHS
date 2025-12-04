"use client";

import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Users,
  Activity,
  Calendar,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";
import { PermissionResponseDto } from "@/types/access-control";

import { getRiskColor, getStatusIcon } from "./columns-helpers";

export function PermissionViewer({
  permission,
}: {
  permission: PermissionResponseDto;
}) {
  const isMobile = useIsMobile();

  const getActionColor = (action: string) => {
    const actionLower = action.toLowerCase();
    switch (actionLower) {
      case "view":
      case "read":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "create":
      case "add":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "edit":
      case "update":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "delete":
      case "remove":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "investigate":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      case "verify":
      case "approve":
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300";
      case "assess":
      case "review":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      case "export":
        return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300";
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "backup":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      case "access":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button
          variant="link"
          className="text-foreground w-fit px-0 text-left h-auto p-0"
        >
          <div className="flex items-center gap-2">
            {getStatusIcon(permission.status)}
            <span className="font-medium">{permission.name}</span>
          </div>
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle className="flex items-center gap-2">
            {getStatusIcon(permission.status)}
            {permission.name}
          </DrawerTitle>
          <DrawerDescription>
            {permission.description ?? "No description available"}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          {/* Permission Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Value</span>
              <Badge variant="outline">{permission.value}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Resource</span>
              <Badge variant="outline" className="capitalize">
                {permission.resource?.replaceAll("_", " ") ||
                  permission.resource?.split("_").join(" ") ||
                  "N/A"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Action</span>
              <Badge className={getActionColor(permission.action)}>
                {permission.action}
              </Badge>
            </div>
            {permission.category && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Category</span>
                <Badge variant="secondary">{permission.category}</Badge>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge
                className={
                  permission.status === "Active"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                    : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                }
              >
                {permission.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Risk Level</span>
              <Badge className={getRiskColor(permission.riskLevel)}>
                {permission.riskLevel === "High" && (
                  <AlertTriangle className="h-3 w-3 mr-1" />
                )}
                {permission.riskLevel}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Usage Statistics */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Usage Statistics
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-lg font-bold text-primary">
                  {permission.usageCount?.toLocaleString() ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">Total Usage</div>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-lg font-bold text-primary">
                  {permission.assignedRoleCount ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  Assigned Roles
                </div>
              </div>
            </div>
            {permission.lastUsed && (
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <div className="text-sm font-medium">
                  {new Date(permission.lastUsed).toLocaleString("en-GB", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <div className="text-xs text-muted-foreground">Last Used</div>
              </div>
            )}
          </div>

          <Separator />

          {/* Assigned Roles */}
          {(permission.roles?.length ?? permission.assignedRoleCount ?? 0) > 0 && (
            <>
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Assigned Roles ({permission.assignedRoleCount})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(permission.roles ?? []).map((role) => (
                    <Badge key={role.id} variant="outline" className="text-xs">
                      {role.name}
                    </Badge>
                  ))}
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Metadata */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Metadata
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>
                  {new Date(permission.createdAt).toLocaleDateString("en-GB")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Modified</span>
                <span>
                  {new Date(permission.updatedAt).toLocaleDateString("en-GB")}
                </span>
              </div>
            </div>
          </div>
        </div>
        <DrawerFooter>
          <Button>Edit Permission</Button>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
