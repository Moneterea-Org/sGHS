"use client";

import { useState } from "react";
import { ArrowLeft, Mail, Smartphone, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";

const verificationCodeSchema = z.object({
  code: z
    .string()
    .min(1, "Verification code is required")
    .max(20, "Verification code is too long"),
});

interface WalletVerificationCodeProps {
  walletAddress: string;
  chainId: string;
  amount: number;
  onBack: () => void;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  isLoading: boolean;
  verificationMethod?: "email" | "phone";
  contactInfo?: string;
}

export function WalletVerificationCode({
  walletAddress,
  chainId,
  amount,
  onBack,
  onVerify,
  onResend,
  isLoading,
  verificationMethod = "email",
  contactInfo,
}: WalletVerificationCodeProps) {
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const form = useForm<{ code: string }>({
    resolver: zodResolver(verificationCodeSchema),
    defaultValues: {
      code: "",
    },
  });

  const handleSubmit = async (data: { code: string }) => {
    try {
      await onVerify(data.code);
    } catch (error: any) {
      toast.error("Verification failed", {
        description: error?.message || "Invalid verification code. Please try again.",
      });
      form.reset();
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    
    setIsResending(true);
    try {
      await onResend();
      toast.success("Verification code sent", {
        description: `A new code has been sent to your ${verificationMethod === "email" ? "email" : "phone"}`,
      });
      // Set cooldown timer (60 seconds)
      setResendCooldown(60);
      const interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      toast.error("Failed to resend code", {
        description: error?.message || "Please try again later",
      });
    } finally {
      setIsResending(false);
    }
  };

  // Format wallet address for display (show first 6 and last 4 characters)
  const displayAddress = `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
            disabled={isLoading}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              Verify Wallet Address
            </CardTitle>
            <CardDescription className="mt-1">
              Enter the verification code sent to your {verificationMethod === "email" ? "email" : "phone"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary */}
        <div className="p-4 rounded-lg bg-muted/50 border border-border/50 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Wallet Address</span>
            <span className="font-mono text-xs font-medium">{displayAddress}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Minting Amount</span>
            <span className="font-semibold">
              {formatCurrency(amount, { currency: "sGHS" })}
            </span>
          </div>
        </div>

        {/* Verification Info */}
        <Alert>
          {verificationMethod === "email" ? (
            <Mail className="h-4 w-4" />
          ) : (
            <Smartphone className="h-4 w-4" />
          )}
          <AlertDescription className="text-sm">
            <strong>Verification Token Sent:</strong> We've sent a verification token to{" "}
            {contactInfo ? (
              <span className="font-medium">{contactInfo}</span>
            ) : (
              `your ${verificationMethod === "email" ? "email address" : "phone number"}`
            )}
            . Please enter it below to confirm your wallet address.
          </AlertDescription>
        </Alert>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter verification token"
                      className="text-center text-lg font-mono"
                      maxLength={20}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter the verification token sent to your {verificationMethod === "email" ? "email" : "phone"}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Didn't receive the code?
              </span>
              <Button
                type="button"
                variant="link"
                onClick={handleResend}
                disabled={isResending || resendCooldown > 0}
                className="h-auto p-0"
              >
                {isResending ? (
                  <>
                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                    Sending...
                  </>
                ) : resendCooldown > 0 ? (
                  `Resend in ${resendCooldown}s`
                ) : (
                  "Resend Code"
                )}
              </Button>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1"
                disabled={isLoading}
              >
                Back
              </Button>
              <Button
                type="submit"
                className="flex-1"
                size="lg"
                disabled={isLoading || !form.formState.isValid}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify & Mint
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

