"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Copy, CheckCircle2, Clock, XCircle, Ban, Flame } from "lucide-react";
import { useRedemptionStatus } from "@/hooks/use-redemption-status";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { useState } from "react";

const statusConfig = {
  AWAITING_SGHS: { icon: Clock, variant: "secondary" as const, label: "Awaiting sGHS" },
  SGHS_RECEIVED: { icon: CheckCircle2, variant: "default" as const, label: "sGHS Received" },
  APPROVED: { icon: CheckCircle2, variant: "default" as const, label: "Approved" },
  BURNING: { icon: Flame, variant: "secondary" as const, label: "Burning" },
  BURNED: { icon: Flame, variant: "default" as const, label: "Burned" },
  PAYOUT_INITIATED: { icon: Clock, variant: "secondary" as const, label: "Payout Initiated" },
  COMPLETED: { icon: CheckCircle2, variant: "default" as const, label: "Completed" },
  FAILED: { icon: XCircle, variant: "destructive" as const, label: "Failed" },
  REJECTED: { icon: XCircle, variant: "destructive" as const, label: "Rejected" },
  CANCELLED: { icon: Ban, variant: "outline" as const, label: "Cancelled" },
} as const;

export default function RedemptionDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: redemption, isLoading, error } = useRedemptionStatus(id);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const status = redemption?.status || "AWAITING_SGHS";
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.AWAITING_SGHS;
  const Icon = config.icon;
  const isAwaiting = status === "AWAITING_SGHS";

  const handleCopyAddress = async (address: string) => {
    await navigator.clipboard.writeText(address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleContinue = () => {
    router.push(`/platform/redeem/success?redemptionId=${id}`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !redemption) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Button variant="ghost" asChild className="w-fit">
          <Link href="/platform/stats/redemptions-history">
            <ArrowLeft className="mr-2 size-4" />
            Back to History
          </Link>
        </Button>
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Failed to load redemption details.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-6">
      <Button variant="ghost" asChild className="w-fit">
        <Link href="/platform/stats/redemptions-history">
          <ArrowLeft className="mr-2 size-4" />
          Back to History
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Redemption Details</CardTitle>
            <Badge variant={config.variant} className="gap-1.5">
              <Icon className="size-3" />
              {config.label}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground font-mono">{id}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Action Required for AWAITING_SGHS */}
          {isAwaiting && (
            <div className="rounded-lg border-2 border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">!</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
                    Action Required
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-200 mb-3">
                    Send your sGHS tokens to complete this redemption.
                  </p>
                  <Button onClick={handleContinue} className="bg-amber-500 hover:bg-amber-600 text-white">
                    Continue Redemption
                    <ExternalLink className="ml-2 size-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Amounts */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Amount to Send</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatCurrency(redemption.amounts.cryptoAmount, { currency: "sGHS" })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">You&apos;ll Receive</p>
              <p className="text-2xl font-bold tabular-nums text-green-600 dark:text-green-400">
                {formatCurrency(redemption.amounts.fiatAmount, { currency: "GHS" })}
              </p>
            </div>
          </div>

          <Separator />

          {/* Burn Address */}
          {redemption.burnAddress && (
            <>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Send sGHS to this Address</p>
                <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                  <code className="flex-1 text-sm break-all">{redemption.burnAddress.address}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyAddress(redemption.burnAddress!.address)}
                  >
                    {copiedAddress ? <CheckCircle2 className="size-4 text-green-500" /> : <Copy className="size-4" />}
                  </Button>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Fiat Account */}
          {redemption.fiatAccount && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Account Name</p>
                  <p className="font-medium">{redemption.fiatAccount.accountName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Provider</p>
                  <p className="font-medium">{redemption.fiatAccount.provider}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account Type</p>
                  <p className="font-medium">{redemption.fiatAccount.type}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account Number</p>
                  <p className="font-medium font-mono">{redemption.fiatAccount.accountNumber}</p>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Timeline */}
          <div>
            <p className="text-sm text-muted-foreground mb-3">Timeline</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Initiated</p>
                <p className="text-sm">
                  {redemption.timeline.initiated
                    ? format(new Date(redemption.timeline.initiated), "MMM d, yyyy 'at' h:mm a")
                    : "—"}
                </p>
              </div>
              {redemption.timeline.tokensReceived && (
                <div>
                  <p className="text-xs text-muted-foreground">Tokens Received</p>
                  <p className="text-sm">
                    {format(new Date(redemption.timeline.tokensReceived), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              )}
              {redemption.timeline.burned && (
                <div>
                  <p className="text-xs text-muted-foreground">Burned</p>
                  <p className="text-sm">
                    {format(new Date(redemption.timeline.burned), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              )}
              {redemption.timeline.completed && (
                <div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="text-sm">
                    {format(new Date(redemption.timeline.completed), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Next Action */}
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm font-medium">Next Step</p>
            <p className="text-sm text-muted-foreground">{redemption.nextAction}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
