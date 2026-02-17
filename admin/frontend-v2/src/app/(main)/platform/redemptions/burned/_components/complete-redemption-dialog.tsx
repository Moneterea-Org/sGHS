"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";
import { useCompleteRedemption } from "@/hooks/use-complete-redemption";
import type { BurnedRedemption } from "@/lib/api/redemptions";

const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

const completeRedemptionSchema = z.object({
  payoutReference: z.string().min(1, "Payout reference is required"),
  payoutProvider: z.string().optional(),
  payoutDate: z.string().optional(),
  notes: z.string().optional(),
});

type CompleteRedemptionFormData = z.infer<typeof completeRedemptionSchema>;

interface CompleteRedemptionDialogProps {
  redemption: BurnedRedemption;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CompleteRedemptionDialog({ redemption, open, onOpenChange }: CompleteRedemptionDialogProps) {
  const completeMutation = useCompleteRedemption(redemption.id);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CompleteRedemptionFormData>({
    resolver: zodResolver(completeRedemptionSchema),
    defaultValues: {
      payoutReference: "",
      payoutProvider: redemption.toAccount?.provider ?? "",
      payoutDate: new Date().toISOString().split("T")[0],
      notes: "",
    },
  });

  const onSubmit = async (data: CompleteRedemptionFormData) => {
    setIsSubmitting(true);
    try {
      await completeMutation.mutateAsync({
        payoutReference: data.payoutReference.trim(),
        payoutProvider: data.payoutProvider?.trim() || undefined,
        payoutDate: data.payoutDate ? new Date(data.payoutDate).toISOString() : undefined,
        notes: data.notes?.trim() || undefined,
      });
      form.reset();
      onOpenChange(false);
    } catch (error) {
      // Error handled by mutation
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      form.reset();
      onOpenChange(false);
    }
  };

  const isMutating = completeMutation.isPending || isSubmitting;

  return (
    <AlertDialog open={open} onOpenChange={handleClose}>
      <AlertDialogContent className="sm:max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Complete Redemption</AlertDialogTitle>
          <AlertDialogDescription>
            Mark this redemption as completed after sending {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })} to the user.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-md border bg-muted/40 p-3 text-sm mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-muted-foreground">User</span>
            <span className="font-medium">{redemption.user?.name ?? "Unknown"}</span>
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-muted-foreground">sGHS Amount</span>
            <span className="font-medium">{formatSghs(redemption.cryptoAmount)} sGHS</span>
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-muted-foreground">Fiat Amount</span>
            <span className="font-medium">
              {formatCurrency(redemption.fiatAmount, { currency: redemption.currency })}
            </span>
          </div>
          {redemption.toAccount && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Account</span>
              <span className="font-medium">
                {redemption.toAccount.provider} - {redemption.toAccount.accountNumber}
              </span>
            </div>
          )}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="payoutReference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payout Reference *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., MTN-REF-123456"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="payoutProvider"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payout Provider</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., MTN Mobile Money"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="payoutDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payout Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add completion notes..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
              <Button
                type="submit"
                disabled={isMutating}
              >
                {isMutating ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Completing...
                  </>
                ) : (
                  "Complete Redemption"
                )}
              </Button>
            </AlertDialogFooter>
          </form>
        </Form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

