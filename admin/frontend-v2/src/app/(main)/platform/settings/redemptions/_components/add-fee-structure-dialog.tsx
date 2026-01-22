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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateFeeStructure } from "@/hooks/use-fee-structure-actions";

interface AddFeeStructureDialogProps {
  trigger: React.ReactNode;
}

export function AddFeeStructureDialog({ trigger }: AddFeeStructureDialogProps) {
  const [open, setOpen] = useState(false);
  const [processingFeeRate, setProcessingFeeRate] = useState("");
  const [minimumFee, setMinimumFee] = useState("");
  const [maximumFee, setMaximumFee] = useState("");
  const [notes, setNotes] = useState("");

  const createFeeStructure = useCreateFeeStructure();

  useEffect(() => {
    if (!open) {
      // Reset form when dialog closes
      setProcessingFeeRate("");
      setMinimumFee("");
      setMaximumFee("");
      setNotes("");
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const rate = parseFloat(processingFeeRate);
    const min = parseFloat(minimumFee);
    const max = parseFloat(maximumFee);

    if (isNaN(rate) || isNaN(min) || isNaN(max) || rate < 0 || rate > 1 || min < 0 || max < 0 || min > max) {
      return;
    }

    createFeeStructure.mutate(
      {
        processingFeeRate: rate,
        minimumFee: min,
        maximumFee: max,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setOpen(false);
        },
      },
    );
  };

  const isSubmitting = createFeeStructure.isPending;
  const rate = parseFloat(processingFeeRate);
  const isValid = !isNaN(rate) && rate >= 0 && rate <= 1 && !isNaN(parseFloat(minimumFee)) && !isNaN(parseFloat(maximumFee)) && parseFloat(minimumFee) >= 0 && parseFloat(maximumFee) >= 0 && parseFloat(minimumFee) <= parseFloat(maximumFee);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Fee Structure</DialogTitle>
          <DialogDescription>
            Create a new redemption fee structure. This will automatically deactivate the current active structure.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="processing-fee-rate">
              Processing Fee Rate <span className="text-muted-foreground">(as decimal, e.g., 0.01 for 1%)</span>
            </Label>
            <div className="relative">
              <DollarSign className="text-muted-foreground pointer-events-none absolute left-2 top-2.5 size-4" />
              <Input
                id="processing-fee-rate"
                type="number"
                step="0.0001"
                min="0"
                max="1"
                value={processingFeeRate}
                onChange={(event) => setProcessingFeeRate(event.target.value)}
                placeholder="0.01"
                required
                disabled={isSubmitting}
                className="pl-8"
              />
            </div>
            {!isNaN(rate) && rate >= 0 && rate <= 1 && (
              <p className="text-muted-foreground text-xs">
                This equals {(rate * 100).toFixed(2)}% of the redemption amount
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="minimum-fee">Minimum Fee (GHS)</Label>
              <Input
                id="minimum-fee"
                type="number"
                step="0.01"
                min="0"
                value={minimumFee}
                onChange={(event) => setMinimumFee(event.target.value)}
                placeholder="1.00"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maximum-fee">Maximum Fee (GHS)</Label>
              <Input
                id="maximum-fee"
                type="number"
                step="0.01"
                min="0"
                value={maximumFee}
                onChange={(event) => setMaximumFee(event.target.value)}
                placeholder="100.00"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          {parseFloat(minimumFee) > parseFloat(maximumFee) && !isNaN(parseFloat(minimumFee)) && !isNaN(parseFloat(maximumFee)) && (
            <p className="text-destructive text-sm">Minimum fee cannot be greater than maximum fee</p>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Additional notes about this fee structure..."
              rows={3}
              disabled={isSubmitting}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !isValid}>
              {isSubmitting ? "Creating..." : "Create Fee Structure"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

