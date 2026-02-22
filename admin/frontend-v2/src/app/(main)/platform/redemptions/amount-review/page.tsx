"use client";
import { useAmountMismatchRedemptions, useReviewAmountMismatch } from "@/hooks/use-amount-mismatch-redemptions";
import { AlertTriangle, CheckCircle, XCircle, RefreshCw } from "lucide-react";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";

function AmountMismatchRedemptionsPageClient() {
  const { data, isLoading, error } = useAmountMismatchRedemptions();
  const [selectedRedemption, setSelectedRedemption] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [action, setAction] = useState<'ACCEPT' | 'REJECT' | 'REFUND' | null>(null);

  const redemptions = data?.redemptions ?? [];

  if (isLoading) {
    return <AmountMismatchSkeleton />;
  }

  if (error) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>Unable to load redemptions</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching amount mismatch redemptions. Try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (redemptions.length === 0) {
    return (
      <Empty className="min-h-[400px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CheckCircle className="h-10 w-10 text-green-500" />
          </EmptyMedia>
          <EmptyTitle>No amount mismatches</EmptyTitle>
          <EmptyDescription>All redemptions have exact amounts. No review required.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Amount Mismatch Review
          </CardTitle>
          <CardDescription>
            Review redemptions where the received amount differs from the expected amount by more than 1%.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Redemption ID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Expected</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Difference</TableHead>
                <TableHead>Type</TableHead>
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
                  <TableCell>{formatCurrency(redemption.expectedAmount, { currency: 'GHS' })}</TableCell>
                  <TableCell>{formatCurrency(redemption.receivedAmount, { currency: 'GHS' })}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className={redemption.difference > 0 ? "text-red-500" : "text-green-500"}>
                        {redemption.difference > 0 ? "+" : ""}{formatCurrency(Math.abs(redemption.difference), { currency: 'GHS' })}
                      </span>
                      <span className="text-xs text-muted-foreground">{redemption.differencePercentage}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={redemption.amountMatch === 'OVERPAYMENT' ? 'destructive' : 'secondary'}>
                      {redemption.amountMatch}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <ReviewDialog
                      redemption={redemption}
                      onReview={(actionType) => {
                        setSelectedRedemption(redemption.id);
                        setAction(actionType);
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedRedemption && action && (
        <ReviewConfirmationDialog
          redemptionId={selectedRedemption}
          action={action}
          notes={reviewNotes}
          onNotesChange={setReviewNotes}
          onClose={() => {
            setSelectedRedemption(null);
            setAction(null);
            setReviewNotes("");
          }}
        />
      )}
    </div>
  );
}

function ReviewDialog({ redemption, onReview }: { redemption: any; onReview: (action: 'ACCEPT' | 'REJECT' | 'REFUND') => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Review</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Review Amount Mismatch</DialogTitle>
          <DialogDescription>
            Review the redemption details and decide how to handle the amount difference.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Expected Amount:</span>
              <p className="font-medium">{formatCurrency(redemption.expectedAmount, { currency: 'GHS' })}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Received Amount:</span>
              <p className="font-medium">{formatCurrency(redemption.receivedAmount, { currency: 'GHS' })}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Difference:</span>
              <p className={`font-medium ${redemption.difference > 0 ? 'text-red-500' : 'text-green-500'}`}>
                {redemption.difference > 0 ? "+" : ""}{formatCurrency(Math.abs(redemption.difference), { currency: 'GHS' })}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Type:</span>
              <Badge variant={redemption.amountMatch === 'OVERPAYMENT' ? 'destructive' : 'secondary'} className="ml-2">
                {redemption.amountMatch}
              </Badge>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Action Options:</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><strong>ACCEPT:</strong> Accept the received amount and proceed with redemption</li>
              <li><strong>REJECT:</strong> Cancel the redemption (user must contact support)</li>
              {redemption.amountMatch === 'OVERPAYMENT' && (
                <li><strong>REFUND:</strong> Accept but require manual refund of excess tokens</li>
              )}
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onReview('REJECT')} className="text-red-500">
            <XCircle className="h-4 w-4 mr-2" />
            Reject
          </Button>
          {redemption.amountMatch === 'OVERPAYMENT' && (
            <Button variant="outline" onClick={() => onReview('REFUND')}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refund
            </Button>
          )}
          <Button onClick={() => onReview('ACCEPT')} className="bg-green-600 hover:bg-green-700">
            <CheckCircle className="h-4 w-4 mr-2" />
            Accept
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewConfirmationDialog({ 
  redemptionId, 
  action, 
  notes, 
  onNotesChange, 
  onClose 
}: { 
  redemptionId: string; 
  action: 'ACCEPT' | 'REJECT' | 'REFUND'; 
  notes: string;
  onNotesChange: (notes: string) => void;
  onClose: () => void;
}) {
  const reviewMutation = useReviewAmountMismatch(redemptionId);

  const handleConfirm = () => {
    reviewMutation.mutate(
      { action, notes },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  const actionConfig = {
    ACCEPT: { title: "Accept Mismatched Amount", description: "Accept the redemption with the received amount. Tokens will be swept automatically.", buttonText: "Accept", variant: "default" as const },
    REJECT: { title: "Reject Redemption", description: "Cancel this redemption. The user will need to contact support to recover their tokens.", buttonText: "Reject", variant: "destructive" as const },
    REFUND: { title: "Accept with Refund", description: "Accept the redemption but require manual refund of the excess amount to the user.", buttonText: "Accept & Refund", variant: "outline" as const },
  };

  const config = actionConfig[action];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div>
            <label htmlFor="review-notes" className="text-sm font-medium">Notes (optional)</label>
            <Textarea
              id="review-notes"
              placeholder="Add any notes about this decision..."
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              className="mt-2"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button 
            variant={config.variant} 
            onClick={handleConfirm}
            disabled={reviewMutation.isPending}
          >
            {reviewMutation.isPending ? "Processing..." : config.buttonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AmountMismatchSkeleton() {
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

export default AmountMismatchRedemptionsPageClient;
