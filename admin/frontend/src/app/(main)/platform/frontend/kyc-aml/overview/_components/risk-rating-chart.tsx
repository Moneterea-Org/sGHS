"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { KycAmlOverview } from "./schema";

interface RiskRatingChartProps {
  data: KycAmlOverview;
}

const chartConfig = {
  count: {
    label: "Users",
    color: "hsl(var(--chart-1))",
  },
};

const riskColors = {
  LOW: "bg-green-500",
  MEDIUM: "bg-yellow-500",
  HIGH: "bg-orange-500",
  PROHIBITED: "bg-red-500",
};

export function RiskRatingChart({ data }: RiskRatingChartProps) {
  const chartData = [
    {
      rating: "Low",
      count: data.riskRatingDistribution.low.count,
      percentage: data.riskRatingDistribution.low.percentage,
      key: "LOW",
    },
    {
      rating: "Medium",
      count: data.riskRatingDistribution.medium.count,
      percentage: data.riskRatingDistribution.medium.percentage,
      key: "MEDIUM",
    },
    {
      rating: "High",
      count: data.riskRatingDistribution.high.count,
      percentage: data.riskRatingDistribution.high.percentage,
      key: "HIGH",
    },
    {
      rating: "Prohibited",
      count: data.riskRatingDistribution.prohibited.count,
      percentage: data.riskRatingDistribution.prohibited.percentage,
      key: "PROHIBITED",
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Risk Rating Distribution</CardTitle>
        <CardDescription className="text-xs">
          User risk assessment across all verified accounts
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0 pl-0 pr-4">
        <ChartContainer config={chartConfig} className="h-[200px]">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="rating"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
        {/* <div className="mt-2 grid grid-cols-4 gap-2">
          {chartData.map((item) => (
            <div
              key={item.rating}
              className="flex flex-col items-center p-1.5 rounded-lg bg-muted"
            >
              <Badge
                variant="outline"
                className={`mb-1 ${
                  riskColors[item.key as keyof typeof riskColors]
                }`}
              >
                {item.rating}
              </Badge>
              <div className="text-lg font-bold">{item.count}</div>
              <div className="text-xs text-muted-foreground">
                {item.percentage}%
              </div>
            </div>
          ))}
        </div> */}
      </CardContent>
    </Card>
  );
}

