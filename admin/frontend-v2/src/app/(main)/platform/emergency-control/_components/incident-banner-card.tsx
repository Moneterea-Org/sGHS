"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";

export function IncidentBannerCard() {
  const [incidentMode, setIncidentMode] = useState(false);
  const [updating, setUpdating] = useState(false);

  const handleToggle = async (checked: boolean) => {
    setUpdating(true);
    try {
      // TODO: call backend — set platform incident mode
      await new Promise((r) => setTimeout(r, 400));
      setIncidentMode(checked);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Card className="border-amber-500/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Incident mode
          <Badge variant="secondary" className="font-normal">
            Platform
          </Badge>
        </CardTitle>
        <CardDescription>
          When enabled, show a prominent banner across the platform and enforce additional audit notes on sensitive actions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-5 text-amber-600" />
            <div className="space-y-0.5">
              <Label htmlFor="incident-mode" className="text-base font-medium">
                Enable incident mode
              </Label>
              <p className="text-sm text-muted-foreground">
                {incidentMode ? "Banner visible to staff; extra logging active." : "Off — normal operation."}
              </p>
            </div>
          </div>
          <Switch
            id="incident-mode"
            checked={incidentMode}
            onCheckedChange={handleToggle}
            disabled={updating}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Platform-level only. Does not pause the smart contract; use Token pause for that.
        </p>
      </CardContent>
    </Card>
  );
}
