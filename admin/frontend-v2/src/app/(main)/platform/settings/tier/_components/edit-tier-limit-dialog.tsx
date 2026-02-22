"use client";

import { useEffect, useState } from "react";
import { DollarSign } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateTierLimit } from "@/hooks/use-tier-limit-actions";
import type { TierLimit } from "@/lib/api/tier-limits";

interface EditTierLimitDialogProps {
  tierLimit: TierLimit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatAmount = (value: number | string): string => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? "0" : num.toString();
};

export function EditTierLimitDialog({ tierLimit, open, onOpenChange }: EditTierLimitDialogProps) {
  const [minimumDeposit, setMinimumDeposit] = useState(formatAmount(tierLimit.minimumDeposit));
  const [singleMint, setSingleMint] = useState(formatAmount(tierLimit.singleMint));
  const [dailyMint, setDailyMint] = useState(formatAmount(tierLimit.dailyMint));
  const [monthlyMint, setMonthlyMint] = useState(formatAmount(tierLimit.monthlyMint));
  const [singleRedemption, setSingleRedemption] = useState(formatAmount(tierLimit.singleRedemption));
  const [dailyRedemption, setDailyRedemption] = useState(formatAmount(tierLimit.dailyRedemption));
  const [monthlyRedemption, setMonthlyRedemption] = useState(formatAmount(tierLimit.monthlyRedemption));

  const updateTierLimit = useUpdateTierLimit(tierLimit.tier);

  useEffect(() => {
    if (open) {
      // Reset form when dialog opens
      setMinimumDeposit(formatAmount(tierLimit.minimumDeposit));
      setSingleMint(formatAmount(tierLimit.singleMint));
      setDailyMint(formatAmount(tierLimit.dailyMint));
      setMonthlyMint(formatAmount(tierLimit.monthlyMint));
      setSingleRedemption(formatAmount(tierLimit.singleRedemption));
      setDailyRedemption(formatAmount(tierLimit.dailyRedemption));
      setMonthlyRedemption(formatAmount(tierLimit.monthlyRedemption));
    }
  }, [open, tierLimit]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    updateTierLimit.mutate(
      {
        minimumDeposit: parseFloat(minimumDeposit) || 0,
        singleMint: parseFloat(singleMint) || 0,
        dailyMint: parseFloat(dailyMint) || 0,
        monthlyMint: parseFloat(monthlyMint) || 0,
        singleRedemption: parseFloat(singleRedemption) || 0,
        dailyRedemption: parseFloat(dailyRedemption) || 0,
        monthlyRedemption: parseFloat(monthlyRedemption) || 0,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      },
    );
  };

  const isSubmitting = updateTierLimit.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {tierLimit.tier.replace("TIER_", "Tier ")} Limits</DialogTitle>
          <DialogDescription>Update transaction limits for this KYC tier.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="minimum-deposit">Minimum Deposit (GHS)</Label>
            <div className="relative">
              <DollarSign className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
              <Input
                id="minimum-deposit"
                type="number"
                step="0.01"
                min="0"
                value={minimumDeposit}
                onChange={(event) => setMinimumDeposit(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
                className="pl-8"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="single-mint">Single Mint (GHS)</Label>
              <Input
                id="single-mint"
                type="number"
                step="0.01"
                min="0"
                value={singleMint}
                onChange={(event) => setSingleMint(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily-mint">Daily Mint (GHS)</Label>
              <Input
                id="daily-mint"
                type="number"
                step="0.01"
                min="0"
                value={dailyMint}
                onChange={(event) => setDailyMint(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="monthly-mint">Monthly Mint (GHS)</Label>
              <Input
                id="monthly-mint"
                type="number"
                step="0.01"
                min="0"
                value={monthlyMint}
                onChange={(event) => setMonthlyMint(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="single-redemption">Single Redemption (GHS)</Label>
              <Input
                id="single-redemption"
                type="number"
                step="0.01"
                min="0"
                value={singleRedemption}
                onChange={(event) => setSingleRedemption(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily-redemption">Daily Redemption (GHS)</Label>
              <Input
                id="daily-redemption"
                type="number"
                step="0.01"
                min="0"
                value={dailyRedemption}
                onChange={(event) => setDailyRedemption(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="monthly-redemption">Monthly Redemption (GHS)</Label>
              <Input
                id="monthly-redemption"
                type="number"
                step="0.01"
                min="0"
                value={monthlyRedemption}
                onChange={(event) => setMonthlyRedemption(event.target.value)}
                placeholder="0.00"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Limits"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

