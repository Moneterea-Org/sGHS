"use client";

import { useRejectedRedemptions } from "@/hooks/use-rejected-redemptions";
import { XCircle, AlertCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { format } from "date-fns";

function RejectedRedemptionsPageClient() {
  const { data, isLoading, error } = useRejectedRedemptions();

  const redemptions = data?.redemptions ?? [];

  if (isLoading) {
    return <RejectedSkeleton />;
  }

  if (error) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle className="h-10 w-10 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>Unable to load redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching rejected redemptions. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (redemptions.length === 0) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <XCircle className="h-10 w-10 text-gray-400" />
          </EmptyMedia>
          <EmptyTitle>No rejected redemptions</EmptyTitle>
          <EmptyDescription>Rejected or cancelled redemptions will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-500" />
            Rejected & Cancelled
          </CardTitle>
          <CardDescription>
            Archive of rejected or cancelled redemptions for audit purposes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redemption ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rejected By</TableHead>
                <TableHead>Rejected At</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {redemptions.map((redemption) => (
                <TableRow key={redemption.id}>
                  <TableCell className="font-mono text-xs">{redemption.id.slice(0, 8)}...</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{redemption.user.name}</span>
                      <span className="text-xs text-muted-foreground">{redemption.user.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>{formatCurrency(redemption.cryptoAmount, { currency: 'GHS' })}</TableCell>
                  <TableCell>
                    <Badge variant="destructive">{redemption.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs">{redemption.rejectedBy.slice(0, 8)}...</span>
                  </TableCell>
                  <TableCell>{format(new Date(redemption.rejectedAt), 'MMM d, yyyy HH:mm')}</TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground max-w-xs truncate">
                      {redemption.rejectionReason || 'No reason provided'}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function RejectedSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-4 w-96" />
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default RejectedRedemptionsPageClient;
