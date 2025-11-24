"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DemographicsData {
  ageGroup: string;
  users: number;
  percentage: string;
  growth: string;
  growthColor: string;
}

interface DemographicsTableProps {
  data: DemographicsData[];
}

export function DemographicsTable({ data }: DemographicsTableProps) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="py-6 px-6">Age Group</TableHead>
              <TableHead className="text-right py-6 px-6">Users</TableHead>
              <TableHead className="text-right py-6 px-6">Percentage</TableHead>
              <TableHead className="text-right py-6 px-6">Growth</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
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
          0 of {data.length} row(s) selected.
        </div>
        <div className="space-x-2 space-y-2">
          <Button variant="outline" size="sm" disabled>
            Export
          </Button>
          <Button variant="outline" size="sm" disabled>
            Filter
          </Button>
        </div>
      </div>
    </div>
  );
}
