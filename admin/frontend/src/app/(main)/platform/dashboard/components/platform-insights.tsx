"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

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

// Dynamically import GrowthChart (heavy with Recharts)
const GrowthChart = dynamic(
  () => import("./growth-chart").then((mod) => ({
    default: mod.GrowthChart,
  })),
  {
    loading: () => (
      <div className="flex items-center justify-center h-[400px]">
        <div className="text-muted-foreground">Loading chart...</div>
      </div>
    ),
    ssr: false,
  }
);

import { UserGrowthData, UserDemographics, RegionData } from "@/types/dashboard";

interface PlatformInsightsProps {
  userGrowth: UserGrowthData[];
  userDemographics: UserDemographics[];
  regionsData: RegionData[];
}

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

export function PlatformInsights({
  userGrowth,
  userDemographics,
  regionsData,
}: PlatformInsightsProps) {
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
            <GrowthChart data={userGrowth} config={chartConfig} />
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
                  {userDemographics.map((row) => (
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
                0 of {userDemographics.length} row(s) selected.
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
