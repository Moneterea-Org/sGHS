"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CheckCircle2, Loader2, Copy, Radio } from "lucide-react";
import type { BurnAddress } from "@/lib/api/redeems";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useVerifyRedemption } from "@/hooks/use-verify-redemption";
import { useRedemptionStatus } from "@/hooks/use-redemption-status";

const verifyTransactionSchema = z.object({
  txHash: z
    .string()
    .min(1, "Transaction hash is required")
    .regex(/^0x[a-fA-F0-9]{64}$/, "Invalid transaction hash format (must be 0x followed by 64 hex characters)"),
});

type VerifyTransactionFormData = z.infer<typeof verifyTransactionSchema>;

function RedeemSuccessContent() {
  const searchParams = useSearchParams();
  const redemptionId = searchParams.get("redemptionId");
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [burnAddress, setBurnAddress] = useState<BurnAddress | null>(null);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const verifyMutation = useVerifyRedemption(redemptionId || "");
  const { data: redemptionStatus } = useRedemptionStatus(redemptionId || undefined);

  // Load burn address from sessionStorage
  useEffect(() => {
    if (redemptionId) {
      const stored = sessionStorage.getItem(`redeem_${redemptionId}_burnAddress`);
      if (stored) {
        try {
          setBurnAddress(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse burn address:", e);
        }
      }
    }
  }, [redemptionId]);

  const handleCopyAddress = async () => {
    if (burnAddress?.address) {
      await navigator.clipboard.writeText(burnAddress.address);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const form = useForm<VerifyTransactionFormData>({
    resolver: zodResolver(verifyTransactionSchema),
    defaultValues: {
      txHash: "",
    },
  });

  const onSubmit = async (data: VerifyTransactionFormData) => {
    if (!redemptionId) return;
    verifyMutation.mutate(data.txHash, {
      onSuccess: () => {
        form.reset();
        setShowVerifyForm(false);
      },
    });
  };

  if (!redemptionId) {
    return (
      <Card className="w-full max-w-md text-center">
        <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
          <CardTitle className="text-2xl">Redemption Initiated Successfully!</CardTitle>
          <CardDescription>
            Your redemption request has been received and is being processed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">What happens next?</h3>
            <ul className="space-y-1.5 text-muted-foreground list-disc list-inside text-left">
              <li>Once tokens burned are confirmed onchain, your GHS will be credited to your selected account</li>
              <li>The transaction will take 1-24 hours to complete</li>
              <li>You&apos;ll receive a notification once the redemption is completed</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md text-center relative">
      {/* Pulsing monitoring dot */}
      {redemptionId && (
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="absolute top-4 right-4 cursor-help">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-primary/40 dark:bg-primary/60 animate-ping" />
                <div className="relative rounded-full bg-primary dark:bg-primary p-1.5 ring-2 ring-background">
                  <Radio className="size-2.5 text-primary-foreground" />
                </div>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Monitoring blockchain for your transaction</p>
          </TooltipContent>
        </Tooltip>
      )}
      <CardHeader className="flex flex-col items-center justify-center space-y-4 pt-8">
        <CardTitle className="text-2xl">Redemption Initiated Successfully!</CardTitle>
        {burnAddress ? (
          <div className="space-y-3 w-full">
             <div className="rounded-lg border-2 border-primary/30 bg-background p-4 space-y-2">
               <div className="flex items-center justify-between gap-2">
                 <p className="text-xs font-medium text-muted-foreground">
                   {burnAddress.chainName}
                 </p>
                 <Button
                   type="button"
                   variant="ghost"
                   size="sm"
                   onClick={handleCopyAddress}
                   className="h-6 w-6 p-0"
                 >
                   {copiedAddress ? (
                     <CheckCircle2 className="size-3.5 text-primary" />
                   ) : (
                     <Copy className="size-3.5" />
                   )}
                 </Button>
               </div>
               <p className="font-mono text-sm break-all text-foreground">
                 {burnAddress.address}
               </p>
             </div>
          </div>
        ) : (
          <CardDescription>
            Your redemption request has been received and is being processed.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">What happens next?</h3>
          <ul className="space-y-1.5 text-muted-foreground list-disc list-inside text-left">
            <li>Send your sGHS tokens to the burn address provided</li>
            <li>You&apos;ll receive a notification once the redemption is completed</li>
          </ul>
        </div>

        {redemptionId && redemptionStatus && (
          <Alert>
            <CheckCircle2 className="size-4" />
            <AlertDescription className="flex flex-col text-left gap-1">
              <span>
                Status:{" "}
                <span className="font-medium">
                  {redemptionStatus.status === "PENDING" ? "Pending (on-chain confirmed)" : redemptionStatus.status}
                </span>
              </span>
              {redemptionStatus.status === "PENDING" && (
                <span className="text-xs text-muted-foreground">
                  We&apos;ve confirmed your transaction on-chain and are finalizing the redemption.
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Verify Transaction Section */}
        <div className="space-y-4 pt-4 border-t">
          {!showVerifyForm ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Already sent your tokens? Verify your transaction to speed up the process.
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setShowVerifyForm(true)}
              >
                Verify Transaction Hash
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="txHash"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transaction Hash</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="0x..."
                          disabled={verifyMutation.isPending}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Enter the transaction hash from your wallet.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowVerifyForm(false);
                      form.reset();
                    }}
                    disabled={verifyMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={verifyMutation.isPending}
                  >
                    {verifyMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      "Verify"
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}

          {verifyMutation.isSuccess && (
            <Alert>
              <CheckCircle2 className="size-4" />
              <AlertDescription>
                Transaction hash submitted successfully! The system will verify it shortly and update your redemption status.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-3 pt-6">
        <Button asChild className="w-full">
          <Link href="/platform/dashboard">Go to Dashboard</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/platform/redeem">Redeem More Tokens</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export function RedeemSuccessClient() {
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12">
            <Loader2 className="size-8 mx-auto animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      }
    >
      <RedeemSuccessContent />
    </Suspense>
  );
}

