"use client";

import {
  FileCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Building2,
  Shield,
  TrendingUp,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KycAmlOverview } from "./schema";

interface StatisticsCardsProps {
  data: KycAmlOverview;
}

export function KYCStatisticsCards({ data }: StatisticsCardsProps) {
  // Add fallback for missing summary
  const summary = data?.summary || {
    totalApplications: 0,
    individualKyc: 0,
    businessKyc: 0,
    pending: 0,
    inProgress: 0,
    verified: 0,
    rejected: 0,
    averageProcessingTime: "0 days",
    complianceRate: 0,
  };

  const cards = [
    {
      title: "Total Applications",
      value: summary.totalApplications.toLocaleString(),
      description: "All KYC submissions",
      icon: FileCheck,
      trend: "+12.5%",
      trendDirection: "up" as const,
    },
    {
      title: "Pending Review",
      value: summary.pending.toLocaleString(),
      description: "Awaiting initial review",
      icon: Clock,
      trend: "-5.2%",
      trendDirection: "down" as const,
      variant: "warning" as const,
    },
    {
      title: "In Progress",
      value: summary.inProgress.toLocaleString(),
      description: "Under verification",
      icon: TrendingUp,
      trend: "+8.3%",
      trendDirection: "up" as const,
      variant: "info" as const,
    },
    {
      title: "Verified",
      value: summary.verified.toLocaleString(),
      description: "Successfully verified",
      icon: CheckCircle2,
      trend: "+15.7%",
      trendDirection: "up" as const,
      variant: "success" as const,
    },
    {
      title: "Rejected",
      value: summary.rejected.toLocaleString(),
      description: "Failed verification",
      icon: XCircle,
      trend: "+2.1%",
      trendDirection: "up" as const,
      variant: "destructive" as const,
    },
    {
      title: "Individual KYC",
      value: summary.individualKyc.toLocaleString(),
      description: "Standard accounts",
      icon: Users,
      percentage: ((summary.individualKyc / summary.totalApplications) * 100).toFixed(1),
    },
    {
      title: "Business KYC",
      value: summary.businessKyc.toLocaleString(),
      description: "Business accounts",
      icon: Building2,
      percentage: ((summary.businessKyc / summary.totalApplications) * 100).toFixed(1),
    },
    {
      title: "Compliance Rate",
      value: `${summary.complianceRate}%`,
      description: "Regulatory compliance",
      icon: Shield,
      trend: "+0.3%",
      trendDirection: "up" as const,
      variant: "success" as const,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const trendColor =
          card.trendDirection === "up"
            ? card.variant === "destructive"
              ? "text-red-600"
              : "text-green-600"
            : "text-orange-600";

        return (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <CardDescription className="flex items-center justify-between mt-1">
                <span>{card.description}</span>
                {card.trend && (
                  <span className={`text-xs font-medium ${trendColor}`}>
                    {card.trend}
                  </span>
                )}
                {card.percentage && (
                  <Badge variant="secondary" className="ml-2">
                    {card.percentage}%
                  </Badge>
                )}
              </CardDescription>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

