"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { KycStatsResponse } from "@/lib/api/kyc";

const chartConfig = {
  standard: {
    label: "Standard",
    color: "hsl(var(--primary))",
  },
  business: {
    label: "Business",
    color: "hsl(var(--muted-foreground))",
  },
} satisfies ChartConfig;

export function KycStatusDistribution({ stats }: { stats: KycStatsResponse }) {
  const chartData = [
    {
      status: "Pending",
      standard: stats.standard.pending,
      business: stats.business.pending,
    },
    {
      status: "In Progress",
      standard: Math.max(0, stats.standard.total - stats.standard.pending - stats.standard.approved - stats.standard.rejected),
      business: Math.max(0, stats.business.total - stats.business.pending - stats.business.approved - stats.business.rejected),
    },
    {
      status: "Verified",
      standard: stats.standard.approved,
      business: stats.business.approved,
    },
    {
      status: "Rejected",
      standard: stats.standard.rejected,
      business: stats.business.rejected,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>KYC Status Distribution</CardTitle>
        <CardDescription>Breakdown of KYC applications by status and account type</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart
            accessibilityLayer
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="status" />
            <YAxis />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="standard" fill={chartConfig.standard.color} radius={[4, 4, 0, 0]} />
            <Bar dataKey="business" fill={chartConfig.business.color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

