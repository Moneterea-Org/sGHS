"use client";

import { Clock, TrendingDown, TrendingUp } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KycAmlOverview } from "./schema";

interface ProcessingMetricsProps {
  data: KycAmlOverview;
}

export function ProcessingMetrics({ data }: ProcessingMetricsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Processing Time Metrics
        </CardTitle>
        <CardDescription>
          Average time to complete KYC verification
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Overall Average</span>
              <Badge variant="secondary" className="text-lg">
                {data.summary.averageProcessingTime}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Individual Accounts</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average:</span>
                  <span className="font-medium">
                    {data.processingTimeMetrics.individual.average}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Median:</span>
                  <span className="font-medium">
                    {data.processingTimeMetrics.individual.median}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fastest:</span>
                  <span className="font-medium text-green-600">
                    {data.processingTimeMetrics.individual.fastest}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Slowest:</span>
                  <span className="font-medium text-orange-600">
                    {data.processingTimeMetrics.individual.slowest}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Business Accounts</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average:</span>
                  <span className="font-medium">
                    {data.processingTimeMetrics.business.average}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Median:</span>
                  <span className="font-medium">
                    {data.processingTimeMetrics.business.median}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fastest:</span>
                  <span className="font-medium text-green-600">
                    {data.processingTimeMetrics.business.fastest}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Slowest:</span>
                  <span className="font-medium text-orange-600">
                    {data.processingTimeMetrics.business.slowest}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

