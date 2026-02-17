"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type {
  UserGrowthData,
  UserDemographics,
  RegionData,
  PlatformMetrics,
} from "@/lib/api/dashboard";

const chartConfig = {
  new: {
    label: "New Users",
    color: "hsl(var(--primary))",
  },
  active: {
    label: "Active Users",
    color: "hsl(210, 100%, 50%)",
  },
} satisfies ChartConfig;

function formatCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `₵${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `₵${(value / 1_000).toFixed(1)}K`;
  }
  return `₵${value.toFixed(0)}`;
}

export function PlatformInsights({
  userGrowth,
  userDemographics,
  regionsData,
  metrics,
}: {
  userGrowth: UserGrowthData[];
  userDemographics: UserDemographics[];
  regionsData: RegionData[];
  metrics: PlatformMetrics;
}) {
  const [activeTab, setActiveTab] = useState("growth");

  const growthChartData = userGrowth.map((item) => ({
    month: item.month,
    new: item.new,
    active: item.active,
  }));

  // Calculate key metrics
  const totalUsers = metrics.activeUsers;
  const activeRate = totalUsers > 0 ? ((metrics.activeUsers / totalUsers) * 100).toFixed(1) : "0.0";
  const avgTransaction = metrics.dailyTransactions > 0
    ? formatCurrency(metrics.totalReserveValue / metrics.dailyTransactions)
    : formatCurrency(0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Insights</CardTitle>
        <CardDescription>sGHS platform analytics and user behavior</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="growth">Growth</TabsTrigger>
            <TabsTrigger value="demographics">Demographics</TabsTrigger>
            <TabsTrigger value="regions">Regions</TabsTrigger>
          </TabsList>

          <TabsContent value="growth" className="mt-6">
            <div className="space-y-6">
              <div>
                <h3 className="mb-4 text-lg font-semibold">Platform User Growth</h3>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                  <BarChart data={growthChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="new" fill={chartConfig.new.color} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="active" fill={chartConfig.active.color} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
              <div>
                <h3 className="mb-4 text-lg font-semibold">Key Metrics</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <TrendingUp className="size-4" />
                        Total Users
                      </div>
                      <div className="mt-2 text-2xl font-bold">{totalUsers.toLocaleString()}</div>
                    </div>
                    <div className="mt-1 text-sm text-green-600">↑ +12.5% from last month</div>
                  </div>
                  <div className="rounded-lg border p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <TrendingUp className="size-4" />
                        Active Rate
                      </div>
                      <div className="mt-2 text-2xl font-bold">{activeRate}%</div>
                    </div>
                    <div className="mt-1 text-sm text-green-600">↑ +2.1% improvement</div>
                  </div>
                  <div className="rounded-lg border p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <TrendingUp className="size-4" />
                        Avg. Transaction
                      </div>
                      <div className="mt-2 text-2xl font-bold">{avgTransaction}</div>
                    </div>
                    <div className="mt-1 text-sm text-green-600">↑ +8.3% growth</div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="demographics" className="mt-6">
            <div className="space-y-4">
              {userDemographics.map((demo) => (
                <div key={demo.ageGroup} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium">{demo.ageGroup}</div>
                    <div className="text-sm text-muted-foreground">
                      {demo.users} users • {demo.percentage}
                    </div>
                  </div>
                  <div className={`text-sm font-medium ${demo.growthColor}`}>{demo.growth}</div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="regions" className="mt-6">
            <div className="space-y-4">
              {regionsData.map((region) => (
                <div key={region.region} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium">{region.region}</div>
                    <div className="text-sm text-muted-foreground">
                      {region.users} users • {region.volume}
                    </div>
                  </div>
                  <div className={`text-sm font-medium ${region.growthColor}`}>{region.growth}</div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

