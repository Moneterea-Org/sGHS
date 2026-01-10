"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FailedRedemption } from "@/services/failed-redemptions.service";
import { useRefundFailedRedemption } from "@/hooks/use-failed-redemptions";

interface RefundRedemptionDialogProps {
  redemption: FailedRedemption;
  children: React.ReactNode;
}

export function RefundRedemptionDialog({
  redemption,
  children,
}: RefundRedemptionDialogProps) {
  const [open, setOpen] = useState(false);
  const refundMutation = useRefundFailedRedemption();

  const handleRefund = async () => {
    try {
      await refundMutation.mutateAsync(redemption.id);
      setOpen(false);
    } catch (error) {
      // Error is handled by the mutation hook
    }
  };

  const cryptoAmount = parseFloat(redemption.cryptoAmount);
  const metadata = redemption.metadata || {};
  const tokensRefunded = metadata.tokensRefunded === true;

  if (tokensRefunded) {
    return null; // Don't show refund button if already refunded
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Refund Tokens</DialogTitle>
          <DialogDescription>
            Refund {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS to the user's balance
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Refund Failed Redemption</AlertTitle>
            <AlertDescription>
              This will restore {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS to the user's token balance.
              The redemption will be marked as refunded.
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <p className="text-sm font-medium">User</p>
            <p className="text-sm text-muted-foreground">
              {redemption.user.firstName} {redemption.user.lastName} ({redemption.user.email})
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Amount to Refund</p>
            <p className="text-lg font-semibold">
              {cryptoAmount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} sGHS
            </p>
          </div>

          {redemption.failureReason && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Failure Reason</p>
              <p className="text-sm text-muted-foreground">{redemption.failureReason}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={refundMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRefund}
            disabled={refundMutation.isPending}
          >
            {refundMutation.isPending ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Refunding...
              </>
            ) : (
              "Refund Tokens"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

