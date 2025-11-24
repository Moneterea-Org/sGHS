"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, DollarSign, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useCreateRedeemFee } from "@/hooks/use-redeem-fees";

// Form schema
const redeemFeeFormSchema = z.object({
  processingFeeRate: z
    .number()
    .min(0, "Processing fee rate must be 0 or greater")
    .max(1, "Processing fee rate cannot exceed 1 (100%)")
    .refine((val) => val >= 0 && val <= 1, {
      message: "Processing fee rate must be between 0 and 1",
    }),
  minimumFee: z
    .number()
    .min(0, "Minimum fee must be 0 or greater")
    .refine((val) => val >= 0, {
      message: "Minimum fee must be 0 or greater",
    }),
  maximumFee: z
    .number()
    .min(0, "Maximum fee must be 0 or greater")
    .refine((val) => val >= 0, {
      message: "Maximum fee must be 0 or greater",
    }),
  notes: z.string().optional(),
}).refine((data) => data.minimumFee <= data.maximumFee, {
  message: "Minimum fee must be less than or equal to maximum fee",
  path: ["minimumFee"],
});

type RedeemFeeFormValues = z.infer<typeof redeemFeeFormSchema>;

interface CreateRedeemFeeDialogProps {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
}

export function CreateRedeemFeeDialog({
  isDialogOpen,
  setIsDialogOpen,
}: CreateRedeemFeeDialogProps) {
  const createFeeMutation = useCreateRedeemFee();

  const form = useForm<RedeemFeeFormValues>({
    resolver: zodResolver(redeemFeeFormSchema),
    defaultValues: {
      processingFeeRate: 0.01, // 1%
      minimumFee: 1,
      maximumFee: 100,
      notes: "",
    },
  });

  const onSubmit = async (values: RedeemFeeFormValues) => {
    try {
      await createFeeMutation.mutateAsync({
        processingFeeRate: values.processingFeeRate,
        minimumFee: values.minimumFee,
        maximumFee: values.maximumFee,
        notes: values.notes || undefined,
      });
      // Reset form and close dialog on success
      form.reset();
      setIsDialogOpen(false);
    } catch (error) {
      // Error is handled by the mutation hook
      console.error("Failed to create redeem fee:", error);
    }
  };

  const processingFeeRate = form.watch("processingFeeRate");
  const percentageDisplay = ((processingFeeRate || 0) * 100).toFixed(2);

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Create New Fee
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[600px] max-w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Create New Redeem Fee
          </DialogTitle>
          <DialogDescription>
            Set the processing fee rate and limits for redemption transactions
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Processing Fee Rate */}
            <FormField
              control={form.control}
              name="processingFeeRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Processing Fee Rate</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.0001"
                        min="0"
                        max="1"
                        placeholder="0.01"
                        className="pr-20"
                        {...field}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || 0;
                          field.onChange(value);
                        }}
                        value={field.value || ""}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <span className="text-sm text-muted-foreground">
                          ({percentageDisplay}%)
                        </span>
                      </div>
                    </div>
                  </FormControl>
                  <FormDescription>
                    The percentage fee rate (e.g., 0.01 = 1%). This will be applied to the redemption amount.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Minimum Fee */}
            <FormField
              control={form.control}
              name="minimumFee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum Fee (GHS)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="1.00"
                      {...field}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        field.onChange(value);
                      }}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormDescription>
                    The minimum fee that will be charged, regardless of the percentage calculation.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Maximum Fee */}
            <FormField
              control={form.control}
              name="maximumFee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Maximum Fee (GHS)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="100.00"
                      {...field}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        field.onChange(value);
                      }}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormDescription>
                    The maximum fee that can be charged, capping the percentage calculation.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes about this fee structure..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional notes about this fee structure (e.g., reason for change, effective date).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Fee Calculation Preview */}
            {processingFeeRate > 0 && (
              <Alert>
                <AlertDescription className="text-sm">
                  <strong>Fee Calculation Example:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>
                      For a 1000 sGHS redemption: {percentageDisplay}% ={" "}
                      {(1000 * processingFeeRate).toFixed(2)} GHS
                    </li>
                    <li>
                      Minimum fee: {form.watch("minimumFee")} GHS
                    </li>
                    <li>
                      Maximum fee: {form.watch("maximumFee")} GHS
                    </li>
                    <li className="font-medium mt-2">
                      Final fee will be between {form.watch("minimumFee")} and{" "}
                      {form.watch("maximumFee")} GHS
                    </li>
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={createFeeMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createFeeMutation.isPending}
              >
                {createFeeMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <DollarSign className="mr-2 h-4 w-4" />
                    Create Fee
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

