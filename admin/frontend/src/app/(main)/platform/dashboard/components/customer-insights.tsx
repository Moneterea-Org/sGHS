"use client";

import { useState } from "react";

import { MapPin, TrendingUp, UserIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { DemographicsTable } from "./demographics-table";
import { GrowthChart } from "./growth-chart";
import { userDemographicsData, regionsData } from "./insights-data";
import { RegionsTable } from "./regions-table";

const platformGrowthData = [
  { month: "Jan", new: 245, active: 890, inactive: 45 },
  { month: "Feb", new: 312, active: 934, inactive: 52 },
  { month: "Mar", new: 289, active: 1023, inactive: 38 },
  { month: "Apr", new: 456, active: 1156, inactive: 61 },
  { month: "May", new: 523, active: 1298, inactive: 47 },
  { month: "Jun", new: 634, active: 1445, inactive: 55 },
];

const chartConfig = {
  new: {
    label: "New Users",
    color: "var(--chart-1)",
  },
  active: {
    label: "Active Users",
    color: "var(--chart-2)",
  },
  inactive: {
    label: "Inactive Users",
    color: "var(--chart-3)",
  },
};

export function PlatformInsights() {
  const [activeTab, setActiveTab] = useState("growth");

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Platform Insights</CardTitle>
        <CardDescription>
          sGHS platform analytics and user behavior
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1 rounded-lg h-12">
            <TabsTrigger
              value="growth"
              className="cursor-pointer flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-foreground"
            >
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">Growth</span>
            </TabsTrigger>
            <TabsTrigger
              value="demographics"
              className="cursor-pointer flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-foreground"
            >
              <UserIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Demographics</span>
            </TabsTrigger>
            <TabsTrigger
              value="regions"
              className="cursor-pointer flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-foreground"
            >
              <MapPin className="h-4 w-4" />
              <span className="hidden sm:inline">Regions</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="growth" className="mt-8 space-y-6">
            <GrowthChart data={platformGrowthData} config={chartConfig} />
          </TabsContent>

          <TabsContent value="demographics" className="mt-8">
            <DemographicsTable data={userDemographicsData} />
          </TabsContent>

          <TabsContent value="regions" className="mt-8">
            <RegionsTable data={regionsData} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
