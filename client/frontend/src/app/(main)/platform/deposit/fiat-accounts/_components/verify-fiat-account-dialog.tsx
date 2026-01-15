"use client";

import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, Mail, CheckCircle, RefreshCw } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

const verifySchema = z.object({
  verificationCode: z
    .string()
    .min(8, "Verification code must be 8 characters")
    .max(8, "Verification code must be 8 characters")
    .regex(/^[0-9a-f]{8}$/, "Invalid verification code format (use lowercase)"),
});

type VerifyFormData = z.infer<typeof verifySchema>;

interface VerifyFiatAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string | null;
  accountType: "BANK" | "MOMO";
  onVerify: (accountId: string, code: string) => Promise<void>;
  isVerifying: boolean;
  onResend?: (accountId: string) => Promise<void>;
}

export function VerifyFiatAccountDialog({
  open,
  onOpenChange,
  accountId,
  accountType,
  onVerify,
  isVerifying,
  onResend,
}: VerifyFiatAccountDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendSuccess, setResendSuccess] = useState(false);

  const form = useForm<VerifyFormData>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      verificationCode: "",
    },
  });

  const handleSubmit = async (data: VerifyFormData) => {
    if (!accountId) return;

    setError(null);
    try {
      await onVerify(accountId, data.verificationCode);
      form.reset();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to verify account. Please try again."
      );
    }
  };

  const handleClose = () => {
    if (!isVerifying) {
      form.reset();
      setError(null);
      setResendSuccess(false);
      onOpenChange(false);
    }
  };

  const handleResend = async () => {
    if (!accountId || !onResend || resendCountdown > 0) return;

    setIsResending(true);
    setError(null);
    setResendSuccess(false);

    try {
      await onResend(accountId);
      setResendSuccess(true);
      setResendCountdown(60); // 60 second countdown
      setTimeout(() => setResendSuccess(false), 3000); // Clear success message after 3 seconds
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to resend code. Please try again."
      );
    } finally {
      setIsResending(false);
    }
  };

  // Countdown timer effect
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => {
        setResendCountdown(resendCountdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCountdown]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Verify Your {accountType === "BANK" ? "Bank" : "Mobile Money"} Account
          </DialogTitle>
          <DialogDescription>
            We've sent a verification code to your email address. Please enter it
            below to verify your account.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FormField
              control={form.control}
              name="verificationCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter 8-character code"
                      maxLength={8}
                      className="font-mono text-center tracking-wider lowercase"
                      {...field}
                      onChange={(e) => {
                        // Convert to lowercase automatically and allow only hex characters
                        const value = e.target.value.toLowerCase().replace(/[^0-9a-f]/g, '');
                        field.onChange(value);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    The code is valid for 15 minutes. Enter it exactly as shown in your email (lowercase).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isVerifying}
                className="flex-1"
              >
                Verify Later
              </Button>
              <Button
                type="submit"
                disabled={isVerifying}
                className="flex-1"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Verify Account
                  </>
                )}
              </Button>
            </div>

            {resendSuccess && (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  Verification code resent successfully! Check your email.
                </AlertDescription>
              </Alert>
            )}

            <div className="text-center pt-2">
              <div className="text-xs text-muted-foreground mb-2">
                Didn't receive the code? Check your spam folder.
              </div>
              {onResend && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={handleResend}
                  disabled={isResending || resendCountdown > 0 || isVerifying}
                  className="text-xs"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      Resending...
                    </>
                  ) : resendCountdown > 0 ? (
                    `Resend code in ${resendCountdown}s`
                  ) : (
                    <>
                      <RefreshCw className="mr-1 h-3 w-3" />
                      Resend verification code
                    </>
                  )}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
