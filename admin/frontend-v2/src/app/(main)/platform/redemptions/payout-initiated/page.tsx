"use client";

import { usePayoutInitiatedRedemptions, useCompletePayoutInitiatedRedemption } from "@/hooks/use-payout-initiated-redemptions";
import { Banknote, CheckCircle, AlertCircle } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { format } from "date-fns";

function PayoutInitiatedRedemptionsPageClient() {
  const { data, isLoading, error } = usePayoutInitiatedRedemptions();
  const [selectedRedemption, setSelectedRedemption] = useState<string | null>(null);

  const redemptions = data?.redemptions ?? [];

  if (isLoading) {
    return <PayoutInitiatedSkeleton />;
  }

  if (error) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle className="h-10 w-10 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>Unable to load redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching payout initiated redemptions. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (redemptions.length === 0) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Banknote className="h-10 w-10 text-green-500" />
          </EmptyMedia>
          <EmptyTitle>No payouts in progress</EmptyTitle>
          <EmptyDescription>Redemptions with initiated payouts will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-green-500" />
            Payout Initiated
          </CardTitle>
          <CardDescription>
            Redemptions where payout has been initiated and is awaiting completion confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redemption ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payout Reference</TableHead>
                <TableHead>Payout Date</TableHead>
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
                  <TableCell>{formatCurrency(redemption.fiatAmount, { currency: 'GHS' })}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{redemption.payoutReference}</Badge>
                  </TableCell>
                  <TableCell>{format(new Date(redemption.payoutDate), 'MMM d, yyyy')}</TableCell>
                  <TableCell>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setSelectedRedemption(redemption.id)}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Complete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedRedemption && (
        <CompleteDialog
          redemptionId={selectedRedemption}
          onClose={() => setSelectedRedemption(null)}
        />
      )}
    </div>
  );
}

function CompleteDialog({ redemptionId, onClose }: { redemptionId: string; onClose: () => void }) {
  const completeMutation = useCompletePayoutInitiatedRedemption(redemptionId);
  const [payoutReference, setPayoutReference] = useState("");
  const [notes, setNotes] = useState("");

  const handleComplete = () => {
    completeMutation.mutate(
      { payoutReference, notes },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Complete Redemption
          </DialogTitle>
          <DialogDescription>
            Confirm that the payout has been completed successfully.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="payout-reference">Payout Reference</Label>
            <Input
              id="payout-reference"
              placeholder="e.g., MTN-REF-123456"
              value={payoutReference}
              onChange={(e) => setPayoutReference(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input
              id="notes"
              placeholder="Any additional notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button 
            onClick={handleComplete}
            disabled={!payoutReference || completeMutation.isPending}
          >
            {completeMutation.isPending ? "Processing..." : "Confirm Complete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayoutInitiatedSkeleton() {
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

export default PayoutInitiatedRedemptionsPageClient;
