"use client";

import { Cell, Label, Pie, PieChart } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { KycAmlOverview } from "./schema";

interface KYCTierChartProps {
  data: KycAmlOverview;
}

const chartConfig = {
  tier1: {
    label: "Tier 1",
    color: "var(--chart-1)",
  },
  tier2: {
    label: "Tier 2",
    color: "var(--chart-2)",
  },
  tier3: {
    label: "Tier 3",
    color: "var(--chart-3)",
  },
};

export function KYCTierChart({ data }: KYCTierChartProps) {
  const id = "kyc-tier-chart";
  
  if (!data.kycTierDistribution) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">KYC Tier Distribution</CardTitle>
        <CardDescription className="text-xs">
          Distribution of verified accounts by KYC tier level
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-muted-foreground text-center py-4 text-sm">
          No tier distribution data available
        </p>
      </CardContent>
    </Card>
  );
  }
  
  const pieData = [
    {
      name: "T1",
      label: "Tier 1",
      value: data.kycTierDistribution.tier1.count,
      fill: "var(--color-tier1)",
    },
    {
      name: "T2",
      label: "Tier 2",
      value: data.kycTierDistribution.tier2.count,
      fill: "var(--color-tier2)",
    },
    {
      name: "T3",
      label: "Tier 3",
      value: data.kycTierDistribution.tier3.count,
      fill: "var(--color-tier3)",
    },
  ];

  const total = pieData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">KYC Tier Distribution</CardTitle>
        <CardDescription className="text-xs">
          Distribution of verified accounts by KYC tier level
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <ChartStyle id={id} config={chartConfig} />
        <ChartContainer id={id} config={chartConfig} className="h-[200px]">
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="rounded-lg border bg-background p-2 shadow-sm">
                      <div className="grid gap-2">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-muted-foreground">
                            {data.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-bold">
                            {data.value.toLocaleString()}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {((data.value / total) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={70}
              innerRadius={40}
              strokeWidth={3}
              label={({ name, percent }) =>
                `${name}: ${(percent * 100).toFixed(1)}%`
              }
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Label
              value={`Total: ${total.toLocaleString()}`}
              position="center"
              className="text-lg font-semibold"
            />
          </PieChart>
        </ChartContainer>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {pieData.map((item, index) => (
            <div
              key={item.name}
              className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <div
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: item.fill }}
                />
                <span className="text-sm font-medium">{item.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold">{item.value.toLocaleString()}</span>
                <span className="text-xs text-muted-foreground">
                  ({((item.value / total) * 100).toFixed(1)}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

