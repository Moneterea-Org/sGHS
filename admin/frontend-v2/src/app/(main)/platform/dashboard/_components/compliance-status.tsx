"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Eye, CheckCircle2, TrendingUp } from "lucide-react";
import type { ComplianceItem } from "@/lib/api/dashboard";

function getRiskLevelVariant(riskLevel: ComplianceItem["riskLevel"]) {
  switch (riskLevel) {
    case "low":
      return "default";
    case "medium":
      return "secondary";
    case "high":
      return "destructive";
    default:
      return "default";
  }
}

export function ComplianceStatus({ items }: { items: ComplianceItem[] }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Compliance Status</CardTitle>
            <CardDescription>Platform compliance monitoring</CardDescription>
          </div>
          <Button variant="outline" size="sm">
            <Eye className="mr-2 size-4" />
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-green-600" />
                  <span className="font-medium text-sm">{item.name}</span>
                </div>
                <Badge variant={getRiskLevelVariant(item.riskLevel)} className="text-xs">
                  {item.riskLevel}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground">
                {item.score}% • {item.category}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{item.score}%</span>
                  <div className="flex items-center gap-1 text-green-600">
                    <TrendingUp className="size-3" />
                    <span className="text-xs">{item.growth}</span>
                  </div>
                </div>
                <Progress value={item.score} className="h-2" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

