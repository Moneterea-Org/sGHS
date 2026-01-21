"use client";

import { Label, Pie, PieChart } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { ReserveBreakdownItem } from "@/lib/api/dashboard";

function formatCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `₵${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `₵${(value / 1_000).toFixed(1)}K`;
  }
  return `₵${value.toFixed(0)}`;
}

export function ReserveBreakdown({ data }: { data: ReserveBreakdownItem[] }) {
  const totalReserve = data.reduce((sum, item) => sum + item.amount, 0);
  const chartData = data.map((item) => ({
    name: item.name,
    value: item.value,
    amount: item.amount,
    fill: item.color,
  }));

  const chartConfig = data.reduce(
    (acc, item) => {
      acc[item.name.toLowerCase().replace(/\s+/g, "")] = {
        label: item.name,
        color: item.color,
      };
      return acc;
    },
    {} as ChartConfig
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Reserve Breakdown</CardTitle>
            <CardDescription>sGHS reserve composition by asset type</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm">
              <option>User Deposits</option>
            </select>
            <Button variant="outline" size="sm">
              <Download className="mr-2 size-4" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-8">
          <ChartContainer config={chartConfig} className="h-64 w-64">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                cornerRadius={4}
              >
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      return (
                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                          <tspan
                            x={viewBox.cx}
                            y={viewBox.cy}
                            className="fill-foreground font-bold text-2xl tabular-nums"
                          >
                            {formatCurrency(totalReserve)}
                          </tspan>
                          <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-sm">
                            Reserve
                          </tspan>
                        </text>
                      );
                    }
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="flex-1 space-y-3">
            {data.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">{formatCurrency(item.amount)}</div>
                  <div className="text-xs text-muted-foreground">{item.value.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

