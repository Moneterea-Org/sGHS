"use client";

import { useApprovedRedemptions, useBurnApprovedRedemption } from "@/hooks/use-approved-redemptions";
import { Flame, AlertCircle } from "lucide-react";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { format } from "date-fns";

function ApprovedRedemptionsPageClient() {
  const { data, isLoading, error } = useApprovedRedemptions();
  const [selectedRedemption, setSelectedRedemption] = useState<string | null>(null);

  const redemptions = data?.redemptions ?? [];

  if (isLoading) {
    return <ApprovedSkeleton />;
  }

  if (error) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle className="h-10 w-10 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>Unable to load redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching approved redemptions. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (redemptions.length === 0) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Flame className="h-10 w-10 text-orange-500" />
          </EmptyMedia>
          <EmptyTitle>No approved redemptions</EmptyTitle>
          <EmptyDescription>Approved redemptions awaiting burn will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            Approved Redemptions
          </CardTitle>
          <CardDescription>
            Redemptions that have been approved and are ready for token burning.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redemption ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Approved By</TableHead>
                <TableHead>Approved At</TableHead>
                <TableHead>Actions</TableHead>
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
                    <Badge variant="secondary">{redemption.approvedBy.slice(0, 8)}...</Badge>
                  </TableCell>
                  <TableCell>{format(new Date(redemption.approvedAt), 'MMM d, yyyy HH:mm')}</TableCell>
                  <TableCell>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setSelectedRedemption(redemption.id)}
                    >
                      <Flame className="h-4 w-4 mr-2" />
                      Burn
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedRedemption && (
        <BurnDialog
          redemptionId={selectedRedemption}
          onClose={() => setSelectedRedemption(null)}
        />
      )}
    </div>
  );
}

function BurnDialog({ redemptionId, onClose }: { redemptionId: string; onClose: () => void }) {
  const burnMutation = useBurnApprovedRedemption(redemptionId);

  const handleBurn = () => {
    burnMutation.mutate(undefined, {
      onSuccess: () => {
        onClose();
      },
    });
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            Burn Tokens
          </DialogTitle>
          <DialogDescription>
            This will burn the sGHS tokens on the blockchain. This action is irreversible.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <p className="text-sm text-orange-800">
              <strong>Warning:</strong> Once tokens are burned, they cannot be recovered. 
              Make sure you have verified the redemption details before proceeding.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button 
            variant="default"
            onClick={handleBurn}
            disabled={burnMutation.isPending}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {burnMutation.isPending ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Burning...
              </>
            ) : (
              <>
                <Flame className="h-4 w-4 mr-2" />
                Confirm Burn
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ApprovedSkeleton() {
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

export default ApprovedRedemptionsPageClient;
