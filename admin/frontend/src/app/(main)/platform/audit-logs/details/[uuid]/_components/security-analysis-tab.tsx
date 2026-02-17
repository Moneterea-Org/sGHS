"use client";

import { Shield } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const riskLevelColors = {
  low: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  medium:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

interface SecurityAnalysisTabProps {
  securityAnalysis: {
    riskScore: number;
    riskLevel: string;
    threatIndicators: string[];
    anomalies: string[];
    recommendations: string[];
  };
}

export function SecurityAnalysisTab({
  securityAnalysis,
}: SecurityAnalysisTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Security Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Risk Score:</span>
          <Badge
            className={`${riskLevelColors[securityAnalysis.riskLevel as keyof typeof riskLevelColors]} px-2 py-1`}
          >
            {securityAnalysis.riskScore}/100
          </Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Risk Level:</span>
          <Badge
            className={`${riskLevelColors[securityAnalysis.riskLevel as keyof typeof riskLevelColors]} px-2 py-1`}
          >
            {securityAnalysis.riskLevel.charAt(0).toUpperCase() +
              securityAnalysis.riskLevel.slice(1)}
          </Badge>
        </div>

        {securityAnalysis.threatIndicators.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Threat Indicators:</h4>
            <ul className="list-disc list-inside space-y-1">
              {securityAnalysis.threatIndicators.map((indicator) => (
                <li key={indicator} className="text-sm text-red-600">
                  {indicator}
                </li>
              ))}
            </ul>
          </div>
        )}

        {securityAnalysis.anomalies.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Anomalies Detected:</h4>
            <ul className="list-disc list-inside space-y-1">
              {securityAnalysis.anomalies.map((anomaly) => (
                <li key={anomaly} className="text-sm text-orange-600">
                  {anomaly}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4 className="font-medium mb-2">Recommendations:</h4>
          <ul className="list-disc list-inside space-y-1">
            {securityAnalysis.recommendations.map((recommendation) => (
              <li key={recommendation} className="text-sm text-blue-600">
                {recommendation}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
