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

const platformMetrics = [
  {
    title: "Total Reserve Value",
    value: "₵54.2M",
    description: "GHS reserves held",
    change: "+12%",
    trend: "up",
    icon: DollarSign,
    footer: "Reserves growing steadily",
    subfooter: "Backing sGHS tokens 1:1",
  },
  {
    title: "Active Users",
    value: "2,350",
    description: "Platform users",
    change: "+5.2%",
    trend: "up",
    icon: Users,
    footer: "Strong user adoption",
    subfooter: "KYC verified users",
  },
  {
    title: "Daily Transactions",
    value: "1,247",
    description: "sGHS transactions",
    change: "-2.1%",
    trend: "down",
    icon: Shield,
    footer: "Slight decrease this period",
    subfooter: "AML monitoring active",
  },
  {
    title: "Compliance Score",
    value: "98.7%",
    description: "Regulatory compliance",
    change: "+0.3%",
    trend: "up",
    icon: BarChart3,
    footer: "Excellent compliance rating",
    subfooter: "BoG requirements met",
  },
];

export function PlatformMetricsOverview() {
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
