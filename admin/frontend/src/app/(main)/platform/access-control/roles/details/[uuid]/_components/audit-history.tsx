"use client";

import { User, Settings, Plus, Minus, Edit } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AuditEntry } from "../../../_components/audit-types";

interface AuditHistoryProps {
  history: AuditEntry[];
}

export function AuditHistory({ history }: AuditHistoryProps) {
  const getActionIcon = (action: string) => {
    switch (action) {
      case "role_created":
        return <Plus className="h-4 w-4" />;
      case "role_updated":
        return <Edit className="h-4 w-4" />;
      case "role_deleted":
        return <Minus className="h-4 w-4" />;
      case "permission_added":
        return <Plus className="h-4 w-4" />;
      case "permission_removed":
        return <Minus className="h-4 w-4" />;
      case "user_assigned":
        return <User className="h-4 w-4" />;
      case "user_unassigned":
        return <User className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "role_created":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "role_updated":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "role_deleted":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "permission_added":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "permission_removed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "user_assigned":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "user_unassigned":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const formatAction = (action: string) => {
    return action.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const getInitials = (email: string) => {
    return email
      .split("@")[0]
      .split(".")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit History</CardTitle>
        <CardDescription>
          Complete history of changes made to this role ({history.length}{" "}
          entries)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.map((entry, index) => (
            <div key={entry.id} className="flex gap-4">
              {/* Timeline indicator */}
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 border-2 border-primary/20">
                  {getActionIcon(entry.action)}
                </div>
                {index < history.length - 1 && (
                  <div className="w-px h-8 bg-border mt-2" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className={getActionColor(entry.action)}>
                      {formatAction(entry.action)}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(entry.timestamp).toLocaleDateString("en-GB", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {getInitials(entry.performedBy)}
                      </AvatarFallback>
                    </Avatar>
                    {entry.performedBy}
                  </div>
                </div>

                <p className="text-sm">{entry.description}</p>

                {/* Show changes if available */}
                {entry.changes.length > 0 && (
                  <div className="bg-muted/50 rounded-md p-3 text-xs">
                    <p className="font-medium mb-2">Changes:</p>
                    <div className="space-y-1">
                      {Object.entries(entry.changes).map(([key, value]) => (
                        <div key={key} className="flex gap-2">
                          <span className="font-medium text-muted-foreground">
                            {key.replace(/_/g, " ")}:
                          </span>
                          <span>
                            {typeof value === "object"
                              ? JSON.stringify(value)
                              : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
