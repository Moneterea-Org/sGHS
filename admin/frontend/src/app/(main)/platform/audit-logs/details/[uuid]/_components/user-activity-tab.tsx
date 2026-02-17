"use client";

import { Activity, User } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface UserActivityTabProps {
  userActivity: {
    totalLogins: number;
    lastLogin: string;
    averageSessionDuration: string;
    failedLoginAttempts: number;
    accountLockouts: number;
    permissionsChanged: number;
    recentActions: Array<{
      action: string;
      timestamp: string;
      description: string;
    }>;
  };
}

export function UserActivityTab({ userActivity }: UserActivityTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Activity Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Total Logins:</span>
            <span className="text-sm font-medium">
              {userActivity.totalLogins}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Last Login:</span>
            <span className="text-sm font-medium">
              {new Date(userActivity.lastLogin).toLocaleDateString("en-US")}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Avg Session:</span>
            <span className="text-sm font-medium">
              {userActivity.averageSessionDuration}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Failed Attempts:
            </span>
            <span className="text-sm font-medium">
              {userActivity.failedLoginAttempts}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Account Lockouts:
            </span>
            <span className="text-sm font-medium">
              {userActivity.accountLockouts}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Permissions Changed:
            </span>
            <span className="text-sm font-medium">
              {userActivity.permissionsChanged}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {userActivity.recentActions.map((action) => (
              <div
                key={`${action.action}-${action.timestamp}`}
                className="flex items-center gap-3 p-2 border rounded"
              >
                <Activity className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium capitalize">
                    {action.action.replace("_", " ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {action.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(action.timestamp).toLocaleString("en-US")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
