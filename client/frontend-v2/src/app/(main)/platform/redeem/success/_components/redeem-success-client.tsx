"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CircleCheck, Copy, Radio, Loader2 } from "lucide-react";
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
  const { data: redemptionStatus, isLoading: statusLoading } = useRedemptionStatus(redemptionId || undefined);

  // Load burn address - try sessionStorage first, then API response
  useEffect(() => {
    if (redemptionId) {
      // Try sessionStorage first (set immediately after confirm)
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

  // Also set burn address from API response (for when user comes back later)
  useEffect(() => {
    if (redemptionStatus?.burnAddress && !burnAddress) {
      setBurnAddress({
        address: redemptionStatus.burnAddress.address,
        chainId: redemptionStatus.burnAddress.chainId,
        chainName: redemptionStatus.amounts?.currency || "Unknown",
        network: "unknown",
        blockExplorerUrl: null,
        isUnique: true,
      });
    }
  }, [redemptionStatus, burnAddress]);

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
                <div
                  className={`absolute inset-0 rounded-full ${
                    redemptionStatus?.status === "SGHS_RECEIVED" ||
                    redemptionStatus?.status === "COMPLETED" ||
                    redemptionStatus?.status === "BURNED"
                      ? "bg-green-500/40"
                      : "bg-primary/40 dark:bg-primary/60"
                  } animate-ping`}
                />
                <div
                  className={`relative rounded-full p-1.5 ring-2 ring-background ${
                    redemptionStatus?.status === "SGHS_RECEIVED" ||
                    redemptionStatus?.status === "COMPLETED" ||
                    redemptionStatus?.status === "BURNED"
                      ? "bg-green-500"
                      : "bg-primary dark:bg-primary"
                  }`}
                >
                  {redemptionStatus?.status === "SGHS_RECEIVED" ||
                  redemptionStatus?.status === "COMPLETED" ||
                  redemptionStatus?.status === "BURNED" ? (
                    <CircleCheck className="size-2.5 text-white" />
                  ) : (
                    <Radio className="size-2.5 text-primary-foreground" />
                  )}
                </div>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {redemptionStatus?.status === "SGHS_RECEIVED" ||
              redemptionStatus?.status === "COMPLETED" ||
              redemptionStatus?.status === "BURNED"
                ? "Tokens confirmed on-chain!"
                : "Monitoring blockchain for your transaction"}
            </p>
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
                      <CircleCheck className="size-3.5 text-primary" />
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
          <Alert
            variant={
              redemptionStatus.status === "SGHS_RECEIVED" ||
              redemptionStatus.status === "COMPLETED" ||
              redemptionStatus.status === "BURNED"
                ? "default"
                : "default"
            }
            className={
              redemptionStatus.status === "SGHS_RECEIVED" ||
              redemptionStatus.status === "COMPLETED" ||
              redemptionStatus.status === "BURNED"
                ? "bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800"
                : "bg-muted"
            }
          >
            {redemptionStatus.status === "SGHS_RECEIVED" ||
            redemptionStatus.status === "COMPLETED" ||
            redemptionStatus.status === "BURNED" ? (
              <CircleCheck className="size-4 text-green-600 dark:text-green-400" />
            ) : (
              <Radio className="size-4 animate-pulse" />
            )}
            <AlertDescription className="flex flex-col text-left gap-1">
              <span>
                Status:{" "}
                <span
                  className={`font-medium ${
                    redemptionStatus.status === "SGHS_RECEIVED" ||
                    redemptionStatus.status === "COMPLETED" ||
                    redemptionStatus.status === "BURNED"
                      ? "text-green-600 dark:text-green-400"
                      : ""
                  }`}
                >
                  {redemptionStatus.status === "AWAITING_SGHS" && "Awaiting sGHS Transfer"}
                  {redemptionStatus.status === "SGHS_RECEIVED" && "Tokens Received - On-chain Confirmed ✓"}
                  {redemptionStatus.status === "APPROVED" && "Approved ✓"}
                  {redemptionStatus.status === "BURNING" && "Burning Tokens..."}
                  {redemptionStatus.status === "BURNED" && "Tokens Burned ✓"}
                  {redemptionStatus.status === "PAYOUT_INITIATED" && "Payout Initiated"}
                  {redemptionStatus.status === "COMPLETED" && "Completed ✓"}
                  {redemptionStatus.status === "REJECTED" && "Rejected"}
                  {redemptionStatus.status === "FAILED" && "Failed"}
                  {redemptionStatus.status === "CANCELLED" && "Cancelled"}
                </span>
              </span>
              {redemptionStatus.status === "AWAITING_SGHS" && (
                <span className="text-xs text-muted-foreground">
                  Send your sGHS tokens to the address above. We&apos;ll detect them automatically.
                </span>
              )}
              {redemptionStatus.status === "SGHS_RECEIVED" && (
                <span className="text-xs text-green-600 dark:text-green-400">
                  Your tokens have been confirmed on-chain! We&apos;re processing your redemption.
                </span>
              )}
              {redemptionStatus.status === "APPROVED" && (
                <span className="text-xs text-muted-foreground">
                  Your redemption has been approved. Preparing to burn tokens...
                </span>
              )}
              {redemptionStatus.status === "BURNING" && (
                <span className="text-xs text-muted-foreground">
                  Your tokens are being burned. This may take a few minutes.
                </span>
              )}
              {redemptionStatus.status === "BURNED" && (
                <span className="text-xs text-green-600 dark:text-green-400">
                  Tokens burned successfully! Your GHS will be credited shortly.
                </span>
              )}
              {redemptionStatus.status === "PAYOUT_INITIATED" && (
                <span className="text-xs text-muted-foreground">
                  Payout has been initiated to your bank account.
                </span>
              )}
              {redemptionStatus.status === "COMPLETED" && (
                <span className="text-xs text-green-600 dark:text-green-400">
                  Redemption complete! Funds have been credited to your account.
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Verify Transaction Section - only show when not yet confirmed on-chain */}
        {redemptionStatus &&
          !["SGHS_RECEIVED", "COMPLETED", "BURNED", "PAYOUT_INITIATED"].includes(redemptionStatus.status) && (
            <div className="space-y-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Track your transaction on the block explorer.
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (burnAddress?.blockExplorerUrl) {
                    window.open(burnAddress.blockExplorerUrl, '_blank');
                  }
                }}
              >
                View Burn Address on Explorer
              </Button>
            </div>
          )}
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

