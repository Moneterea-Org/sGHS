"use client";

import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProcessingTimeMetrics } from "@/lib/api/kyc";

export function ProcessingTimeMetrics({ processingTimes }: { processingTimes?: ProcessingTimeMetrics }) {
  const safeProcessingTimes = processingTimes ?? {
    overallAverage: 0,
    individual: { average: 0, median: 0, fastest: 0, slowest: 0 },
    business: { average: 0, median: 0, fastest: 0, slowest: 0 },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="size-5 text-muted-foreground" />
          Processing Time Metrics
        </CardTitle>
        <CardDescription>Average time to complete KYC verification</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="text-sm text-muted-foreground mb-2">Overall Average</div>
          <Badge variant="secondary" className="text-sm font-semibold">
            {safeProcessingTimes.overallAverage} days
          </Badge>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-sm font-medium mb-3">Individual Accounts</div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-muted-foreground">Average</div>
                <div className="font-medium">{safeProcessingTimes.individual.average} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Median</div>
                <div className="font-medium">{safeProcessingTimes.individual.median} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Fastest</div>
                <div className="font-medium text-emerald-600">{safeProcessingTimes.individual.fastest} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Slowest</div>
                <div className="font-medium text-amber-600">{safeProcessingTimes.individual.slowest} days</div>
              </div>
            </div>
          </div>

          <div>
            <div className="text-sm font-medium mb-3">Business Accounts</div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-muted-foreground">Average</div>
                <div className="font-medium">{safeProcessingTimes.business.average} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Median</div>
                <div className="font-medium">{safeProcessingTimes.business.median} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Fastest</div>
                <div className="font-medium text-emerald-600">{safeProcessingTimes.business.fastest} days</div>
              </div>
              <div>
                <div className="text-muted-foreground">Slowest</div>
                <div className="font-medium text-amber-600">{safeProcessingTimes.business.slowest} days</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

