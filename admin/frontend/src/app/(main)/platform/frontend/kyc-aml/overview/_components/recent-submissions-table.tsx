"use client";

import { formatDistanceToNow } from "date-fns";
import { Building2, User, CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { KycAmlOverview } from "./schema";

interface RecentSubmissionsTableProps {
  data: KycAmlOverview;
}

const statusConfig = {
  PENDING: {
    label: "Pending",
    icon: Clock,
    variant: "secondary" as const,
    color: "text-yellow-600",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: AlertCircle,
    variant: "default" as const,
    color: "text-blue-600",
  },
  VERIFIED: {
    label: "Verified",
    icon: CheckCircle2,
    variant: "default" as const,
    color: "text-green-600",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    variant: "destructive" as const,
    color: "text-red-600",
  },
};

const riskColors = {
  LOW: "bg-green-100 text-green-800 border-green-300",
  MEDIUM: "bg-yellow-100 text-yellow-800 border-yellow-300",
  HIGH: "bg-orange-100 text-orange-800 border-orange-300",
  PROHIBITED: "bg-red-100 text-red-800 border-red-300",
};

export function RecentSubmissionsTable({
  data,
}: RecentSubmissionsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent KYC Submissions</CardTitle>
        <CardDescription>
          Latest KYC applications and their verification status
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Applicant</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.recentSubmissions.map((submission) => {
              const status = statusConfig[submission.status as keyof typeof statusConfig] || statusConfig.PENDING;
              const StatusIcon = status.icon;
              const maxProgress = submission.type === "INDIVIDUAL" ? 6 : 8;

              return (
                <TableRow key={submission.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <div className="font-medium">{submission.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {submission.email}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {submission.type === "BUSINESS" ? (
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <User className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="text-sm">
                        {submission.type === "BUSINESS" ? "Business" : "Individual"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={status.variant} className="gap-1">
                      <StatusIcon className={`h-3 w-3 ${status.color}`} />
                      {status.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {submission.tier ? (
                      <Badge variant="outline">{submission.tier}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        riskColors[
                          submission.riskRating.toUpperCase() as keyof typeof riskColors
                        ] || riskColors.MEDIUM
                      }
                    >
                      {submission.riskRating}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{
                            width: `${(submission.progress / maxProgress) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-8">
                        {submission.progress}/{maxProgress}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {formatDistanceToNow(new Date(submission.submittedAt), {
                        addSuffix: true,
                      })}
                    </div>
                    {submission.verifiedAt && (
                      <div className="text-xs text-muted-foreground">
                        Verified{" "}
                        {formatDistanceToNow(new Date(submission.verifiedAt), {
                          addSuffix: true,
                        })}
                      </div>
                    )}
                    {submission.rejectedAt && (
                      <div className="text-xs text-red-600">
                        Rejected{" "}
                        {formatDistanceToNow(new Date(submission.rejectedAt), {
                          addSuffix: true,
                        })}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

