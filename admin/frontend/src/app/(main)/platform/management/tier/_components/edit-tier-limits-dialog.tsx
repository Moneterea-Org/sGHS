"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, Edit } from "lucide-react";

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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useUpdateTierLimits } from "@/hooks/use-tier-limits";
import { TierLevel, TierDetails } from "@/types/tier-limits";

const tierLimitsSchema = z.object({
  singleMint: z.number().min(0, "Single mint limit must be 0 or greater"),
  dailyMint: z.number().min(0, "Daily mint limit must be 0 or greater"),
  monthlyMint: z.number().min(0, "Monthly mint limit must be 0 or greater"),
  singleTransaction: z.number().min(0, "Single transaction limit must be 0 or greater"),
  dailyTransaction: z.number().min(0, "Daily transaction limit must be 0 or greater"),
  monthlyTransaction: z.number().min(0, "Monthly transaction limit must be 0 or greater"),
  singleRedemption: z.number().min(0, "Single redemption limit must be 0 or greater"),
  dailyRedemption: z.number().min(0, "Daily redemption limit must be 0 or greater"),
  monthlyRedemption: z.number().min(0, "Monthly redemption limit must be 0 or greater"),
}).refine((data) => data.singleMint <= data.dailyMint, {
  message: "Single mint limit cannot exceed daily mint limit",
  path: ["singleMint"],
}).refine((data) => data.dailyMint <= data.monthlyMint, {
  message: "Daily mint limit cannot exceed monthly mint limit",
  path: ["dailyMint"],
}).refine((data) => data.singleTransaction <= data.dailyTransaction, {
  message: "Single transaction limit cannot exceed daily transaction limit",
  path: ["singleTransaction"],
}).refine((data) => data.dailyTransaction <= data.monthlyTransaction, {
  message: "Daily transaction limit cannot exceed monthly transaction limit",
  path: ["dailyTransaction"],
}).refine((data) => data.singleRedemption <= data.dailyRedemption, {
  message: "Single redemption limit cannot exceed daily redemption limit",
  path: ["singleRedemption"],
}).refine((data) => data.dailyRedemption <= data.monthlyRedemption, {
  message: "Daily redemption limit cannot exceed monthly redemption limit",
  path: ["dailyRedemption"],
});

type TierLimitsFormValues = z.infer<typeof tierLimitsSchema>;

interface EditTierLimitsDialogProps {
  tier: TierLevel;
  tierDetails: TierDetails;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function EditTierLimitsDialog({
  tier,
  tierDetails,
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: EditTierLimitsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = controlledOnOpenChange || setInternalOpen;
  const updateTierLimitsMutation = useUpdateTierLimits();

  const form = useForm<TierLimitsFormValues>({
    resolver: zodResolver(tierLimitsSchema),
    defaultValues: {
      singleMint: tierDetails.singleMint,
      dailyMint: tierDetails.dailyMint,
      monthlyMint: tierDetails.monthlyMint,
      singleTransaction: tierDetails.singleTransaction,
      dailyTransaction: tierDetails.dailyTransaction,
      monthlyTransaction: tierDetails.monthlyTransaction,
      singleRedemption: tierDetails.singleRedemption,
      dailyRedemption: tierDetails.dailyRedemption,
      monthlyRedemption: tierDetails.monthlyRedemption,
    },
  });

  // Reset form when dialog opens or tierDetails changes
  useEffect(() => {
    if (isOpen && tierDetails) {
      form.reset({
        singleMint: tierDetails.singleMint,
        dailyMint: tierDetails.dailyMint,
        monthlyMint: tierDetails.monthlyMint,
        singleTransaction: tierDetails.singleTransaction,
        dailyTransaction: tierDetails.dailyTransaction,
        monthlyTransaction: tierDetails.monthlyTransaction,
        singleRedemption: tierDetails.singleRedemption,
        dailyRedemption: tierDetails.dailyRedemption,
        monthlyRedemption: tierDetails.monthlyRedemption,
      });
    }
  }, [isOpen, tierDetails, form]);

  const onSubmit = async (values: TierLimitsFormValues) => {
    try {
      await updateTierLimitsMutation.mutateAsync({
        tier,
        request: {
          singleMint: values.singleMint,
          dailyMint: values.dailyMint,
          monthlyMint: values.monthlyMint,
          singleTransaction: values.singleTransaction,
          dailyTransaction: values.dailyTransaction,
          monthlyTransaction: values.monthlyTransaction,
          singleRedemption: values.singleRedemption,
          dailyRedemption: values.dailyRedemption,
          monthlyRedemption: values.monthlyRedemption,
        },
      });
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to update tier limits:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="sm:max-w-[85vw] lg:max-w-[900px] w-full">
        <DialogHeader>
          <DialogTitle>Edit {tier} Limits</DialogTitle>
          <DialogDescription>
            Update transaction limits for {tier}. Changes will take effect immediately.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Mint Limits */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">Mint Limits</h4>
                <FormField
                  control={form.control}
                  name="singleMint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Single Mint</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per transaction</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dailyMint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daily Mint</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per day</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="monthlyMint"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Mint</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per month</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Transaction Limits */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">Transaction Limits</h4>
                <FormField
                  control={form.control}
                  name="singleTransaction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Single Transaction</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per transaction</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dailyTransaction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daily Transaction</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per day</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="monthlyTransaction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Transaction</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per month</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Redemption Limits */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">Redemption Limits</h4>
                <FormField
                  control={form.control}
                  name="singleRedemption"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Single Redemption</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per transaction</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dailyRedemption"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daily Redemption</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per day</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="monthlyRedemption"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Redemption</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value?.toString() || ""}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">Per month</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={updateTierLimitsMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateTierLimitsMutation.isPending}>
                {updateTierLimitsMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Edit className="mr-2 h-4 w-4" />
                Update Limits
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

