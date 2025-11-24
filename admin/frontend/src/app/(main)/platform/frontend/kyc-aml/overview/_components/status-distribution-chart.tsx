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
import { KycAmlOverview } from "./schema";

interface StatusDistributionChartProps {
  data: KycAmlOverview;
}

const chartConfig = {
  count: {
    label: "Total",
    color: "hsl(var(--chart-1))",
  },
  individual: {
    label: "Individual",
    color: "hsl(var(--chart-2))",
  },
  business: {
    label: "Business",
    color: "hsl(var(--chart-3))",
  },
};

export function StatusDistributionChart({
  data,
}: StatusDistributionChartProps) {
  const chartData = [
    {
      status: "Pending",
      count: data.statusBreakdown.pending.count,
      individual: data.statusBreakdown.pending.individual,
      business: data.statusBreakdown.pending.business,
    },
    {
      status: "In Progress",
      count: data.statusBreakdown.inProgress.count,
      individual: data.statusBreakdown.inProgress.individual,
      business: data.statusBreakdown.inProgress.business,
    },
    {
      status: "Verified",
      count: data.statusBreakdown.verified.count,
      individual: data.statusBreakdown.verified.individual,
      business: data.statusBreakdown.verified.business,
    },
    {
      status: "Rejected",
      count: data.statusBreakdown.rejected.count,
      individual: data.statusBreakdown.rejected.individual,
      business: data.statusBreakdown.rejected.business,
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">KYC Status Distribution</CardTitle>
        <CardDescription className="text-xs">
          Breakdown of KYC applications by status and account type
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0 pl-0 pr-4">
        <ChartContainer config={chartConfig} className="h-[200px]">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="status"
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
            <Bar
              dataKey="individual"
              fill="var(--color-individual)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="business"
              fill="var(--color-business)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

