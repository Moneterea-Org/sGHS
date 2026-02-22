"use client";

import { useBurningRedemptions } from "@/hooks/use-burning-redemptions";
import { Loader2, Clock, ExternalLink } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { format } from "date-fns";

function BurningRedemptionsPageClient() {
  const { data, isLoading, error } = useBurningRedemptions();

  const redemptions = data?.redemptions ?? [];

  if (isLoading) {
    return <BurningSkeleton />;
  }

  if (error) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Clock className="h-10 w-10 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>Unable to load redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching burning redemptions. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (redemptions.length === 0) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Loader2 className="h-10 w-10 text-blue-500" />
          </EmptyMedia>
          <EmptyTitle>No burning in progress</EmptyTitle>
          <EmptyDescription>Redemptions currently being burned will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
            Burning in Progress
          </CardTitle>
          <CardDescription>
            Redemptions where tokens are currently being burned on the blockchain.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redemption ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Chain</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Transaction</TableHead>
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
                    <Badge variant="outline">{redemption.chainId}</Badge>
                  </TableCell>
                  <TableCell>{format(new Date(redemption.burnedAt), 'MMM d, yyyy HH:mm')}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Burning
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {redemption.burnTxHash ? (
                      <Button variant="ghost" size="sm" asChild>
                        <a 
                          href={redemption.blockExplorer || '#'} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1"
                        >
                          <span className="font-mono text-xs">{redemption.burnTxHash.slice(0, 6)}...</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Pending</span>
                    )}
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

function BurningSkeleton() {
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

export default BurningRedemptionsPageClient;
