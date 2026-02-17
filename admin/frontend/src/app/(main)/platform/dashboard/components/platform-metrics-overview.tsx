"use client";

import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Shield,
  BarChart3,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PlatformMetrics } from "@/types/dashboard";

interface PlatformMetricsOverviewProps {
  data: PlatformMetrics;
}

export function PlatformMetricsOverview({ data }: PlatformMetricsOverviewProps) {
  // Format numbers
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `₵${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `₵${(value / 1000).toFixed(1)}K`;
    }
    return `₵${value.toFixed(2)}`;
  };

  const formatNumber = (value: number) => {
    return value.toLocaleString("en-US");
  };

  const platformMetrics = [
    {
      title: "Total Reserve Value",
      value: formatCurrency(data.totalReserveValue),
      description: "GHS reserves held",
      change: `${data.reserveChange >= 0 ? "+" : ""}${data.reserveChange.toFixed(1)}%`,
      trend: data.reserveChange >= 0 ? "up" : "down",
      icon: DollarSign,
      footer: data.reserveChange >= 0 ? "Reserves growing steadily" : "Reserves decreasing",
      subfooter: "Backing sGHS tokens 1:1",
    },
    {
      title: "Active Users",
      value: formatNumber(data.activeUsers),
      description: "Platform users",
      change: `${data.userChange >= 0 ? "+" : ""}${data.userChange.toFixed(1)}%`,
      trend: data.userChange >= 0 ? "up" : "down",
      icon: Users,
      footer: data.userChange >= 0 ? "Strong user adoption" : "User growth slowing",
      subfooter: "KYC verified users",
    },
    {
      title: "Daily Transactions",
      value: formatNumber(data.dailyTransactions),
      description: "sGHS transactions",
      change: `${data.transactionChange >= 0 ? "+" : ""}${data.transactionChange.toFixed(1)}%`,
      trend: data.transactionChange >= 0 ? "up" : "down",
      icon: Shield,
      footer: data.transactionChange >= 0 ? "Transaction volume increasing" : "Slight decrease this period",
      subfooter: "AML monitoring active",
    },
    {
      title: "Compliance Score",
      value: `${data.complianceScore.toFixed(1)}%`,
      description: "Regulatory compliance",
      change: `${data.complianceChange >= 0 ? "+" : ""}${data.complianceChange.toFixed(1)}%`,
      trend: data.complianceChange >= 0 ? "up" : "down",
      icon: BarChart3,
      footer: data.complianceScore >= 95 ? "Excellent compliance rating" : "Compliance needs attention",
      subfooter: "BoG requirements met",
    },
  ];
  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs grid gap-4 sm:grid-cols-2 @5xl:grid-cols-4">
      {platformMetrics.map((metric) => {
        const TrendIcon = metric.trend === "up" ? TrendingUp : TrendingDown;

        return (
          <Card key={metric.title} className=" cursor-pointer">
            <CardHeader>
              <CardDescription>{metric.title}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                {metric.value}
              </CardTitle>
              <CardAction>
                <Badge variant="outline">
                  <TrendIcon className="h-4 w-4" />
                  {metric.change}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className="flex-col items-start gap-1.5 text-sm">
              <div className="line-clamp-1 flex gap-2 font-medium">
                {metric.footer} <TrendIcon className="size-4" />
              </div>
              <div className="text-muted-foreground">{metric.subfooter}</div>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
