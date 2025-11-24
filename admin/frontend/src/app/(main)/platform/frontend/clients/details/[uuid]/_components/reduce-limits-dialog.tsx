"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, TrendingDown } from "lucide-react";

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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useReduceLimitsForRisk } from "@/hooks/use-clients";

const reduceLimitsSchema = z.object({
  reductionPercentage: z
    .number()
    .min(1, "Reduction percentage must be at least 1%")
    .max(100, "Reduction percentage cannot exceed 100%"),
  reason: z.string().min(1, "Reason is required"),
});

type ReduceLimitsFormValues = z.infer<typeof reduceLimitsSchema>;

interface ReduceLimitsDialogProps {
  clientId: string;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ReduceLimitsDialog({
  clientId,
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: ReduceLimitsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = controlledOnOpenChange || setInternalOpen;
  const reduceLimitsMutation = useReduceLimitsForRisk();

  const form = useForm<ReduceLimitsFormValues>({
    resolver: zodResolver(reduceLimitsSchema),
    defaultValues: {
      reductionPercentage: 50,
      reason: "",
    },
  });

  const onSubmit = async (values: ReduceLimitsFormValues) => {
    try {
      await reduceLimitsMutation.mutateAsync({
        userId: clientId,
        request: {
          reductionPercentage: values.reductionPercentage,
          reason: values.reason,
        },
      });
      form.reset();
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to reduce limits:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Reduce Limits For Risk</DialogTitle>
          <DialogDescription>
            Reduce transaction limits by a percentage for risk management purposes.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reductionPercentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reduction Percentage (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter reason for reducing limits..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={reduceLimitsMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={reduceLimitsMutation.isPending}>
                {reduceLimitsMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <TrendingDown className="mr-2 h-4 w-4" />
                Reduce Limits
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

