"use client";

import {
  Eye,
  Shield,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const complianceItems = [
  {
    id: 1,
    name: "AML Monitoring",
    status: "active",
    score: 98.7,
    growth: "+2.3%",
    riskLevel: "low",
    category: "Anti-Money Laundering",
  },
  {
    id: 2,
    name: "KYC Verification",
    status: "active",
    score: 96.2,
    growth: "+1.8%",
    riskLevel: "low",
    category: "Identity Verification",
  },
  {
    id: 3,
    name: "Transaction Screening",
    status: "active",
    score: 94.5,
    growth: "+0.5%",
    riskLevel: "medium",
    category: "Risk Management",
  },
  {
    id: 4,
    name: "Regulatory Reporting",
    status: "pending",
    score: 89.3,
    growth: "+8.1%",
    riskLevel: "medium",
    category: "Compliance",
  },
  {
    id: 5,
    name: "Audit Trail",
    status: "active",
    score: 99.1,
    growth: "+0.1%",
    riskLevel: "low",
    category: "Record Keeping",
  },
];

export function ComplianceStatus() {
  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "pending":
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case "failed":
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <Shield className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <Card className="cursor-pointer">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle>Compliance Status</CardTitle>
          <CardDescription>Platform compliance monitoring</CardDescription>
        </div>
        <Button variant="outline" size="sm" className="cursor-pointer">
          <Eye className="h-4 w-4 mr-2" />
          View All
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {complianceItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center p-3 rounded-lg border gap-2"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
              {getStatusIcon(item.status)}
            </div>
            <div className="flex gap-2 items-center justify-between space-x-3 flex-1 flex-wrap">
              <div className="">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <Badge className={getRiskColor(item.riskLevel)}>
                    {item.riskLevel}
                  </Badge>
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex items-center space-x-1">
                    <Shield className="h-3 w-3 text-blue-400" />
                    <span className="text-xs text-muted-foreground">
                      {item.score}%
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">
                    {item.category}
                  </span>
                </div>
              </div>
              <div className="text-right space-y-1">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium">{item.score}%</p>
                  <Badge
                    variant="outline"
                    className="text-green-600 border-green-200 cursor-pointer"
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {item.growth}
                  </Badge>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-muted-foreground">Score</span>
                  <Progress value={item.score} className="w-12 h-1" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
