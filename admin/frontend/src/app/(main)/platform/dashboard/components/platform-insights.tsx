"use client";

import { useState } from "react";

import { MapPin, TrendingUp, UserIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { GrowthChart } from "./growth-chart";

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

const userDemographicsData = [
  {
    ageGroup: "18-24",
    users: 2847,
    percentage: "18.0%",
    growth: "+15.2%",
    growthColor: "text-green-600",
  },
  {
    ageGroup: "25-34",
    users: 4521,
    percentage: "28.5%",
    growth: "+8.7%",
    growthColor: "text-green-600",
  },
  {
    ageGroup: "35-44",
    users: 3982,
    percentage: "25.1%",
    growth: "+3.4%",
    growthColor: "text-blue-600",
  },
  {
    ageGroup: "45-54",
    users: 2734,
    percentage: "17.2%",
    growth: "+1.2%",
    growthColor: "text-orange-600",
  },
  {
    ageGroup: "55+",
    users: 1763,
    percentage: "11.2%",
    growth: "-2.1%",
    growthColor: "text-red-600",
  },
];

const regionsData = [
  {
    region: "Greater Accra",
    users: 6847,
    volume: "₵847,523",
    growth: "+12.3%",
    growthColor: "text-green-600",
  },
  {
    region: "Ashanti",
    users: 4521,
    volume: "₵563,891",
    growth: "+9.7%",
    growthColor: "text-green-600",
  },
  {
    region: "Western",
    users: 2892,
    volume: "₵321,456",
    growth: "+18.4%",
    growthColor: "text-blue-600",
  },
  {
    region: "Central",
    users: 1123,
    volume: "₵187,234",
    growth: "+15.8%",
    growthColor: "text-green-600",
  },
  {
    region: "Others",
    users: 464,
    volume: "₵67,891",
    growth: "+5.2%",
    growthColor: "text-orange-600",
  },
];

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
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-b">
                    <TableHead className="py-5 px-6 font-semibold">
                      Age Group
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Users
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Percentage
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Growth
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userDemographicsData.map((row) => (
                    <TableRow
                      key={row.ageGroup}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="font-medium py-5 px-6">
                        {row.ageGroup}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        {row.users.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        {row.percentage}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        <span className={`font-medium ${row.growthColor}`}>
                          {row.growth}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-end space-x-2 py-6">
              <div className="text-muted-foreground text-sm hidden sm:block">
                0 of {userDemographicsData.length} row(s) selected.
              </div>
              <div className="space-x-2 space-y-2">
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="regions" className="mt-8">
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-b">
                    <TableHead className="py-5 px-6 font-semibold">
                      Region
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Users
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Volume
                    </TableHead>
                    <TableHead className="text-right py-5 px-6 font-semibold">
                      Growth
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {regionsData.map((row) => (
                    <TableRow
                      key={row.region}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="font-medium py-5 px-6">
                        {row.region}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        {row.users.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        {row.volume}
                      </TableCell>
                      <TableCell className="text-right py-5 px-6">
                        <span className={`font-medium ${row.growthColor}`}>
                          {row.growth}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-end space-x-2 py-6">
              <div className="text-muted-foreground text-sm hidden sm:block">
                0 of {regionsData.length} row(s) selected.
              </div>
              <div className="space-x-2 space-y-2">
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
