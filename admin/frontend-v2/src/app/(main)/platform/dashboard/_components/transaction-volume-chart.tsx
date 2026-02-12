"use client";

import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { TransactionVolumeData } from "@/lib/api/dashboard";

const chartConfig = {
  volume: {
    label: "Volume",
    color: "hsl(var(--primary))",
  },
  target: {
    label: "Target",
    color: "hsl(var(--muted-foreground))",
  },
} satisfies ChartConfig;

function formatCurrency(value: number): string {
  if (value >= 1_000) {
    return `₵${(value / 1_000).toFixed(0)}K`;
  }
  return `₵${value.toFixed(0)}`;
}

export function TransactionVolumeChart({
  data,
  compact = false,
}: {
  data: TransactionVolumeData[];
  compact?: boolean;
}) {
  const chartData = data.map((item) => ({
    month: item.month,
    volume: item.volume,
    target: item.target,
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Transaction Volume</CardTitle>
            <CardDescription>Monthly sGHS transaction volume vs targets</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm">
              <option>Last 12 mon</option>
            </select>
            <Button variant="outline" size="sm">
              <Download className="mr-2 size-4" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className={compact ? "h-64 w-full" : "h-80 w-full"}
        >
          <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <defs>
              <linearGradient id="fillVolume" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-volume)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-volume)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={formatCurrency} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => formatCurrency(Number(value))}
                  labelFormatter={(label) => `Month: ${label}`}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="volume"
              stroke="var(--color-volume)"
              fill="url(#fillVolume)"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="target"
              stroke="var(--color-target)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

