import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface OverviewTabProps {
  clientDetails: {
    phone: string;
    dateOfBirth: string;
    nationalId: string;
    address: string;
    annualIncome: string;
  };
  performanceMetrics: {
    totalVolume: string;
    averageTransactionSize: string;
    successRate: number;
    complianceScore: number;
  };
  recentActivity: Array<{
    id: string;
    description: string;
    timestamp: string;
    status: string;
  }>;
}

export function OverviewTab({
  clientDetails,
  performanceMetrics,
  recentActivity,
}: OverviewTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Phone</span>
              <span className="text-sm">{clientDetails.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Date of Birth
              </span>
              <span className="text-sm">{clientDetails.dateOfBirth}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">National ID</span>
              <span className="text-sm font-mono">
                {clientDetails.nationalId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Address</span>
              <span className="text-sm">{clientDetails.address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Annual Income
              </span>
              <span className="text-sm">{clientDetails.annualIncome}</span>
            </div>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Total Volume
              </span>
              <span className="text-sm font-medium">
                {performanceMetrics.totalVolume}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Average Transaction
              </span>
              <span className="text-sm font-medium">
                {performanceMetrics.averageTransactionSize}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Success Rate
              </span>
              <span className="text-sm font-medium">
                {performanceMetrics.successRate}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Compliance Score
              </span>
              <span className="text-sm font-medium">
                {performanceMetrics.complianceScore}/100
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="flex items-center gap-3 p-3 rounded-lg border"
              >
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xs">📊</span>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">
                    {activity.description}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(activity.timestamp).toLocaleString("en-US")}
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {activity.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
