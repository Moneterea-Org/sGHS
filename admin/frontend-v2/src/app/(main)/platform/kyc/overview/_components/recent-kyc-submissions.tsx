"use client";

import { format } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePendingKyc } from "@/hooks/use-pending-kyc";
import { useApprovedKyc } from "@/hooks/use-approved-kyc";
import type { PendingKycRecord } from "@/lib/api/kyc";

const statusStyles: Record<string, string> = {
  PENDING: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  IN_PROGRESS: "border-sky-500/40 text-sky-600 bg-sky-500/10",
  VERIFIED: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  REJECTED: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return "-";
  }
};

const getProgressPercent = (record: PendingKycRecord) => {
  const rawProgress = record.progress ?? 0;
  const maxSteps = record.type === "BUSINESS" ? 8 : 6;
  return rawProgress > maxSteps ? rawProgress : Math.round((rawProgress / maxSteps) * 100);
};

export function RecentKycSubmissions() {
  const { data: pendingData } = usePendingKyc();
  const { data: approvedData } = useApprovedKyc();

  // Combine and sort by submittedAt (most recent first)
  const allRecords: PendingKycRecord[] = [
    ...(pendingData ?? []),
    ...(approvedData ?? []),
  ].sort((a, b) => {
    const aDate = new Date(a.submittedAt).getTime();
    const bDate = new Date(b.submittedAt).getTime();
    return bDate - aDate;
  });

  const recentRecords = allRecords.slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent KYC Submissions</CardTitle>
        <CardDescription>Latest KYC applications and their verification status</CardDescription>
      </CardHeader>
      <CardContent>
        {recentRecords.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground">
            No KYC submissions found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRecords.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{record.name}</span>
                        <span className="text-xs text-muted-foreground">{record.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {record.type === "BUSINESS" ? "Business" : "Individual"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${statusStyles[record.status] ?? "border-muted-foreground/30 text-muted-foreground"}`}
                      >
                        {record.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {record.riskRating ? record.riskRating.replace("_", " ").toLowerCase() : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{getProgressPercent(record)}%</div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(record.submittedAt)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/platform/kyc/pending/details/${record.id}?type=${record.type}`}>
                          View
                          <ArrowUpRight className="ml-1 size-3" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

