"use client";

import {
  ArrowUpRight,
  ArrowDownLeft,
  Globe,
  Zap,
  Building2,
} from "lucide-react";
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

const chartData = [
  {
    period: "last-week",
    remittances: 1200,
    payments: 800,
    investments: 1500,
    other: 300,
  },
];

const chartConfig = {
  remittances: {
    label: "Remittances",
    color: "var(--chart-1)",
  },
  payments: {
    label: "Digital Payments",
    color: "var(--chart-2)",
  },
  investments: {
    label: "DeFi Investments",
    color: "var(--chart-3)",
  },
  // other: {
  //   label: "Other",
  //   color: "var(--chart-4)",
  // },
} satisfies ChartConfig;

export function ExpenseSummary() {
  const totalExpenses = chartData.length
    ? chartData[0].remittances +
      chartData[0].payments +
      chartData[0].investments +
      chartData[0].other
    : 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>sGHS Usage Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Separator />

        <div className="h-32">
          <ChartContainer config={chartConfig}>
            <RadialBarChart
              margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
              data={chartData}
              endAngle={180}
              innerRadius={80}
              outerRadius={130}
            >
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      return (
                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) - 16}
                            className="fill-foreground text-2xl font-bold tabular-nums"
                          >
                            {formatCurrency(totalExpenses, {
                              noDecimals: true,
                              currency: "GHS",
                            })}
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) + 4}
                            className="fill-muted-foreground"
                          >
                            Used
                          </tspan>
                        </text>
                      );
                    }
                  }}
                />
              </PolarRadiusAxis>
              <RadialBar
                dataKey="other"
                stackId="a"
                cornerRadius={4}
                fill="var(--color-other)"
                className="stroke-card stroke-4"
              />
              <RadialBar
                dataKey="investments"
                stackId="a"
                cornerRadius={4}
                fill="var(--color-investments)"
                className="stroke-card stroke-4"
              />
              <RadialBar
                dataKey="payments"
                stackId="a"
                cornerRadius={4}
                fill="var(--color-payments)"
                className="stroke-card stroke-4"
              />
              <RadialBar
                dataKey="remittances"
                stackId="a"
                cornerRadius={4}
                fill="var(--color-remittances)"
                className="stroke-card stroke-4"
              />
            </RadialBarChart>
          </ChartContainer>
        </div>
        <Separator />
        <div className="flex justify-between gap-4">
          <div className="flex flex-1 flex-col items-center space-y-2">
            <div className="bg-muted flex size-10 items-center justify-center rounded-full">
              <Globe className="stroke-chart-1 size-5" />
            </div>
            <div className="space-y-0.5 text-center">
              <p className="text-muted-foreground text-xs uppercase">
                Remittances
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(chartData[0].remittances, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
          <Separator orientation="vertical" className="!h-auto" />
          <div className="flex flex-1 flex-col items-center space-y-2">
            <div className="bg-muted flex size-10 items-center justify-center rounded-full">
              <Zap className="stroke-chart-2 size-5" />
            </div>
            <div className="space-y-0.5 text-center">
              <p className="text-muted-foreground text-xs uppercase">
                Digital Payments
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(chartData[0].payments, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
          <Separator orientation="vertical" className="!h-auto" />
          <div className="flex flex-1 flex-col items-center space-y-2">
            <div className="bg-muted flex size-10 items-center justify-center rounded-full">
              <Building2 className="stroke-chart-3 size-5" />
            </div>
            <div className="space-y-0.5 text-center">
              <p className="text-muted-foreground text-xs uppercase">
                DeFi Investments
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(chartData[0].investments, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
          {/* <Separator orientation="vertical" className="!h-auto" />
          <div className="flex flex-1 flex-col items-center space-y-2">
            <div className="bg-muted flex size-10 items-center justify-center rounded-full">
              <ArrowUpRight className="stroke-chart-4 size-5" />
            </div>
            <div className="space-y-0.5 text-center">
              <p className="text-muted-foreground text-xs uppercase">Other</p>
              <p className="font-medium tabular-nums">{formatCurrency(chartData[0].other, { noDecimals: true, currency: "GHS" })}</p>
            </div>
          </div> */}
        </div>
        <span className="text-muted-foreground text-xs tabular-nums">
          Weekly usage limit:{" "}
          {formatCurrency(500000, { noDecimals: true, currency: "GHS" })}
        </span>
      </CardContent>
    </Card>
  );
}
