"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, Settings } from "lucide-react";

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
import { useSetCustomLimits } from "@/hooks/use-clients";

const customLimitsSchema = z.object({
  dailyMint: z.number().min(0, "Daily mint limit must be 0 or greater"),
  monthlyMint: z.number().min(0, "Monthly mint limit must be 0 or greater"),
  dailyTransaction: z.number().min(0, "Daily transaction limit must be 0 or greater"),
  monthlyTransaction: z.number().min(0, "Monthly transaction limit must be 0 or greater"),
  reason: z.string().min(1, "Reason is required"),
  expiresAt: z.string().min(1, "Expiration date is required"),
});

type CustomLimitsFormValues = z.infer<typeof customLimitsSchema>;

interface SetCustomLimitsDialogProps {
  clientId: string;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function SetCustomLimitsDialog({
  clientId,
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: SetCustomLimitsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = controlledOnOpenChange || setInternalOpen;
  const setCustomLimitsMutation = useSetCustomLimits();

  const form = useForm<CustomLimitsFormValues>({
    resolver: zodResolver(customLimitsSchema),
    defaultValues: {
      dailyMint: 10000,
      monthlyMint: 50000,
      dailyTransaction: 10000,
      monthlyTransaction: 50000,
      reason: "",
      expiresAt: "",
    },
  });

  const onSubmit = async (values: CustomLimitsFormValues) => {
    try {
      await setCustomLimitsMutation.mutateAsync({
        userId: clientId,
        request: {
          limits: {
            dailyMint: values.dailyMint,
            monthlyMint: values.monthlyMint,
            dailyTransaction: values.dailyTransaction,
            monthlyTransaction: values.monthlyTransaction,
          },
          reason: values.reason,
          expiresAt: new Date(values.expiresAt).toISOString(),
        },
      });
      form.reset();
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to set custom limits:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Set Custom Limits</DialogTitle>
          <DialogDescription>
            Set custom transaction limits for this client. These limits will override the default
            tier limits.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dailyMint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Daily Mint Limit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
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
                name="monthlyMint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Mint Limit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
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
                name="dailyTransaction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Daily Transaction Limit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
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
                name="monthlyTransaction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Transaction Limit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter reason for setting custom limits..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="expiresAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expires At</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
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
                disabled={setCustomLimitsMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={setCustomLimitsMutation.isPending}>
                {setCustomLimitsMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Settings className="mr-2 h-4 w-4" />
                Set Limits
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

