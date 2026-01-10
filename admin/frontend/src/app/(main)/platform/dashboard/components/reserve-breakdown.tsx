"use client";

import * as React from "react";

import { Label, Pie, PieChart, Sector } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";

import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { ReserveBreakdownItem } from "@/types/dashboard";

interface ReserveBreakdownProps {
  data: ReserveBreakdownItem[];
}

const chartConfig = {
  reserve: {
    label: "Reserve",
  },
  amount: {
    label: "Amount",
  },
  deposits: {
    label: "User Deposits",
    color: "var(--chart-1)",
  },
  withdraw: {
    label: "Withdrawals",
    color: "var(--chart-3)",
  },
  pending: {
    label: "Pending Transactions",
    color: "var(--chart-4)",
  },
};

// Valid category keys
const VALID_CATEGORIES = [
  "deposits",
  "reserve",
  "withdraw",
  "pending",
] as const;
type ValidCategory = (typeof VALID_CATEGORIES)[number];

// Helper function to safely get chart config using switch statement
const getChartConfig = (category: string) => {
  switch (category) {
    case "deposits":
      return chartConfig.deposits;
    case "reserve":
      return chartConfig.reserve;
    case "withdraw":
      return chartConfig.withdraw;
    case "pending":
      return chartConfig.pending;
    default:
      return chartConfig.deposits; // Fallback
  }
};

// Type guard to check if a string is a valid category
const isValidCategory = (category: string): category is ValidCategory => {
  return VALID_CATEGORIES.includes(category as ValidCategory);
};

export function ReserveBreakdown({ data }: ReserveBreakdownProps) {
  const id = "reserve-breakdown";
  
  // Map backend names to component categories
  const nameToCategory: Record<string, ValidCategory> = {
    "User Deposits": "deposits",
    "Reserve Pool": "reserve",
    "Withdrawals": "withdraw",
    "Pending Transactions": "pending",
  };

  // Map data to match expected format
  const reserveData = data.map((item) => {
    const category = nameToCategory[item.name] || "deposits";
    return {
      category: category as ValidCategory,
      value: item.value,
      amount: item.amount,
      fill: item.color,
    };
  });

  const [activeCategory, setActiveCategory] =
    React.useState<ValidCategory>(reserveData[0]?.category || "deposits");

  const activeIndex = React.useMemo(
    () => reserveData.findIndex((item) => item.category === activeCategory),
    [activeCategory, reserveData],
  );

  const categories = React.useMemo(
    () => reserveData.map((item) => item.category),
    [reserveData],
  );

  // Safe handler for category changes
  const handleCategoryChange = (category: string) => {
    if (isValidCategory(category)) {
      setActiveCategory(category);
    }
  };

  return (
    <Card data-chart={id} className="flex flex-col cursor-pointer">
      <ChartStyle id={id} config={chartConfig} />
      <CardHeader className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 pb-2">
        <div>
          <CardTitle>Reserve Breakdown</CardTitle>
          <CardDescription>
            sGHS reserve composition by asset type
          </CardDescription>
        </div>
        <div className="flex items-center space-x-2">
          <Select value={activeCategory} onValueChange={handleCategoryChange}>
            <SelectTrigger
              className="w-[175px] rounded-lg cursor-pointer"
              aria-label="Select a category"
            >
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent align="end" className="rounded-lg">
              {categories.map((key) => {
                const config = getChartConfig(key);

                return (
                  <SelectItem
                    key={key}
                    value={key}
                    className="rounded-md [&_span]:flex cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-3 w-3 shrink-0 "
                        style={{
                          backgroundColor: `var(--color-${key})`,
                        }}
                      />
                      {config.label}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Button variant="outline" className="cursor-pointer">
            Export
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
          <div className="flex justify-center">
            <ChartContainer
              id={id}
              config={chartConfig}
              className="mx-auto aspect-square w-full max-w-[300px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Pie
                  data={reserveData}
                  dataKey="amount"
                  nameKey="category"
                  innerRadius={60}
                  strokeWidth={5}
                  activeIndex={activeIndex}
                  activeShape={({
                    outerRadius = 0,
                    ...props
                  }: PieSectorDataItem) => (
                    <g>
                      <Sector {...props} outerRadius={outerRadius + 10} />
                      <Sector
                        {...props}
                        outerRadius={outerRadius + 25}
                        innerRadius={outerRadius + 12}
                      />
                    </g>
                  )}
                >
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        const activeData = reserveData.find(
                          (item, idx) => idx === activeIndex,
                        );
                        const displayAmount = activeData
                          ? (activeData.amount / 1000).toFixed(0)
                          : "0";

                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-3xl font-bold"
                            >
                              ₵{displayAmount}K
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) + 24}
                              className="fill-muted-foreground"
                            >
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
          </div>

          <div className="flex flex-col justify-center space-y-4">
            {reserveData.map((item, index) => {
              const config = getChartConfig(item.category);
              const isActive = index === activeIndex;

              return (
                <div
                  key={item.category}
                  className={`flex items-center justify-between p-3 rounded-lg transition-colors cursor-pointer ${
                    isActive ? "bg-muted" : "hover:bg-muted/50"
                  }`}
                  onClick={() => handleCategoryChange(item.category)}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-3 w-3 shrink-0 rounded-full"
                      style={{
                        backgroundColor: `var(--color-${item.category})`,
                      }}
                    />
                    <span className="font-medium">{config.label}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">
                      ₵{(item.amount / 1000).toFixed(1)}K
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {item.value}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
