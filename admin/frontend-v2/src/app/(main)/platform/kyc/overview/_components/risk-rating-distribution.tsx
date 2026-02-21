"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { RiskRatingDistribution } from "@/lib/api/kyc";

const chartConfig = {
  count: {
    label: "Count",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export function RiskRatingDistribution({ riskRatings }: { riskRatings?: RiskRatingDistribution }) {
  const safeRiskRatings = riskRatings ?? { low: 0, medium: 0, high: 0, prohibited: 0 };
  const chartData = [
    { rating: "Low", count: safeRiskRatings.low },
    { rating: "Medium", count: safeRiskRatings.medium },
    { rating: "High", count: safeRiskRatings.high },
    { rating: "Prohibited", count: safeRiskRatings.prohibited },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk Rating Distribution</CardTitle>
        <CardDescription>User risk assessment across all verified accounts</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart
            accessibilityLayer
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="rating" />
            <YAxis />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill={chartConfig.count.color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

