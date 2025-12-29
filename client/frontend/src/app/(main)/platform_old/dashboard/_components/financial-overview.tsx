"use client";

import { ArrowDownLeft, ArrowUpRight, Shield, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

const chartData = [
  { month: "Jan", deposits: 2000, withdrawals: 4000, reserves: 9500 },
  { month: "Feb", deposits: 2200, withdrawals: 4200, reserves: 9500 },
  { month: "Mar", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Apr", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "May", deposits: 2200, withdrawals: 4200, reserves: 9500 },
  { month: "Jun", deposits: 2000, withdrawals: 4000, reserves: 9500 },
  { month: "Jul", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Aug", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Sep", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Oct", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Nov", deposits: 2100, withdrawals: 4100, reserves: 9500 },
  { month: "Dec", deposits: 2100, withdrawals: 4100, reserves: 9500 },
];

const chartConfig = {
  deposits: {
    label: "Deposits",
    color: "var(--chart-1)",
  },
  withdrawals: {
    label: "Withdrawals",
    color: "var(--chart-2)",
  },
  reserves: {
    label: "Reserves",
    color: "var(--chart-3)",
  },
} as ChartConfig;

export function FinancialOverview() {
  const totalDeposits = chartData.reduce((acc, item) => acc + item.deposits, 0);
  const totalWithdrawals = chartData.reduce(
    (acc, item) => acc + item.withdrawals,
    0,
  );
  const totalReserves = chartData.reduce((acc, item) => acc + item.reserves, 0);
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>sGHS Financial Overview</CardTitle>
        <CardDescription>
          Track your sGHS deposits, withdrawals, and reserve backing at a
          glance.
        </CardDescription>
        <CardAction>
          <Select defaultValue="last-year">
            <SelectTrigger>
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last-year">Last Year</SelectItem>
              <SelectItem value="last-month">Last Month</SelectItem>
              <SelectItem value="ytd">Year to Date</SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Separator />
        <div className="flex flex-col items-start justify-between gap-2 py-5 md:flex-row md:items-stretch md:gap-0">
          <div className="flex flex-1 items-center justify-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border">
              <ArrowDownLeft className="stroke-chart-1 size-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase">
                Deposits
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(totalDeposits, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
          <Separator orientation="vertical" className="!h-auto" />
          <div className="flex flex-1 items-center justify-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border">
              <ArrowUpRight className="stroke-chart-2 size-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase">
                Withdrawals
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(totalWithdrawals, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
          <Separator orientation="vertical" className="!h-auto" />
          <div className="flex flex-1 items-center justify-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border">
              <Shield className="stroke-chart-3 size-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase">
                Reserves
              </p>
              <p className="font-medium tabular-nums">
                {formatCurrency(totalReserves, {
                  noDecimals: true,
                  currency: "GHS",
                })}
              </p>
            </div>
          </div>
        </div>
        <Separator />
        <ChartContainer className="max-h-72 w-full" config={chartConfig}>
          <BarChart
            margin={{ left: -25, right: 0, top: 25, bottom: 0 }}
            accessibilityLayer
            data={chartData}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickMargin={8}
              tickFormatter={(value) =>
                `${value >= 1000 ? value / 1000 + "k" : value}`
              }
              domain={[0, 20000]}
            />
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Bar
              dataKey="deposits"
              stackId="a"
              fill={chartConfig.deposits.color}
            />
            <Bar
              dataKey="withdrawals"
              stackId="a"
              fill={chartConfig.withdrawals.color}
            />
            <Bar
              dataKey="reserves"
              stackId="a"
              fill={chartConfig.reserves.color}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
