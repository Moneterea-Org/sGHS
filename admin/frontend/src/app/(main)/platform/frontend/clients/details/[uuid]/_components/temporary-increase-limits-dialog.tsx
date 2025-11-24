"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, TrendingUp } from "lucide-react";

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
import { useTemporaryIncreaseLimits } from "@/hooks/use-clients";

const temporaryIncreaseSchema = z.object({
  multiplier: z.number().min(1, "Multiplier must be at least 1"),
  durationDays: z.number().min(1, "Duration must be at least 1 day"),
  reason: z.string().min(1, "Reason is required"),
});

type TemporaryIncreaseFormValues = z.infer<typeof temporaryIncreaseSchema>;

interface TemporaryIncreaseLimitsDialogProps {
  clientId: string;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TemporaryIncreaseLimitsDialog({
  clientId,
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: TemporaryIncreaseLimitsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = controlledOnOpenChange || setInternalOpen;
  const temporaryIncreaseMutation = useTemporaryIncreaseLimits();

  const form = useForm<TemporaryIncreaseFormValues>({
    resolver: zodResolver(temporaryIncreaseSchema),
    defaultValues: {
      multiplier: 2,
      durationDays: 30,
      reason: "",
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      form.reset({
        multiplier: 2,
        durationDays: 30,
        reason: "",
      });
    }
  }, [isOpen, form]);

  const onSubmit = async (values: TemporaryIncreaseFormValues) => {
    try {
      await temporaryIncreaseMutation.mutateAsync({
        userId: clientId,
        request: {
          multiplier: values.multiplier,
          durationDays: values.durationDays,
          reason: values.reason,
        },
      });
      form.reset();
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to temporarily increase limits:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Temporary Increase Limits</DialogTitle>
          <DialogDescription>
            Temporarily increase limits by a multiplier for a specified duration.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="multiplier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Multiplier</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      min="1"
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value === "" ? undefined : parseFloat(value) || 1);
                      }}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="durationDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (Days)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value === "" ? undefined : parseInt(value) || 1);
                      }}
                      onBlur={field.onBlur}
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
                      placeholder="Enter reason for temporary increase..."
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
                disabled={temporaryIncreaseMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={temporaryIncreaseMutation.isPending}>
                {temporaryIncreaseMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <TrendingUp className="mr-2 h-4 w-4" />
                Increase Limits
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

