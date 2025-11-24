"use client";

import { Settings } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SystemContextTabProps {
  systemContext: {
    serverVersion: string;
    environment: string;
    region: string;
    deploymentId: string;
    buildNumber: string;
  };
}

export function SystemContextTab({ systemContext }: SystemContextTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          System Context
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Server Version:
            </span>
            <span className="text-sm font-medium">
              {systemContext.serverVersion}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Environment:</span>
            <span className="text-sm font-medium">
              {systemContext.environment}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Region:</span>
            <span className="text-sm font-medium">{systemContext.region}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">
              Deployment ID:
            </span>
            <span className="text-sm font-mono">
              {systemContext.deploymentId}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Build Number:</span>
            <span className="text-sm font-mono">
              {systemContext.buildNumber}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
