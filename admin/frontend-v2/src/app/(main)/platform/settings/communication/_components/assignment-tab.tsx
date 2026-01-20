"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function AssignmentTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Assignment</h2>
        <p className="text-muted-foreground text-sm">Configure email assignment rules and routing.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Email Assignment Rules</CardTitle>
          <CardDescription>Manage how emails are assigned and routed to different providers.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Assignment Rules</p>
                <p className="text-muted-foreground text-sm">Configure email routing and assignment logic</p>
              </div>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

