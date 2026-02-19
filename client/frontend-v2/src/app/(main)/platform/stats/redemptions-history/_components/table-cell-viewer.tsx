"use client";

import { CheckCircle2, Clock, XCircle, Ban, Flame, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { useIsMobile } from "@/hooks/use-mobile";
import { useRedemptionStatus } from "@/hooks/use-redemption-status";
import type { Redemption } from "@/lib/api/redeems";
import { useState } from "react";
import { useRouter } from "next/navigation";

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

export function TableCellViewer({ item }: { item: Redemption }) {
  const isMobile = useIsMobile();
  const router = useRouter();
  const [copiedAddress, setCopiedAddress] = useState(false);
  const status = item.status || "AWAITING_SGHS";
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.AWAITING_SGHS;
  const Icon = config.icon;

  const isAwaiting = status === "AWAITING_SGHS";

  const handleCopyAddress = async (address: string) => {
    await navigator.clipboard.writeText(address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleContinue = () => {
    router.push(`/platform/redeem/success?redemptionId=${item.id}`);
  };

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="h-auto p-0 font-mono text-sm">
          {item.id.slice(0, 8)}...
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>Redemption Details</DrawerTitle>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="grid gap-4">
            {/* Status Badge */}
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Badge variant={config.variant} className="w-fit gap-1.5">
                <Icon className="size-3" />
                {config.label}
              </Badge>
            </div>

            {/* Continue Action for AWAITING_SGHS */}
            {isAwaiting && (
              <>
                <Separator />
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
                      <Button
                        onClick={handleContinue}
                        className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                      >
                        Continue Redemption
                        <ExternalLink className="ml-2 size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}

            <Separator />

            {/* Amounts */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Amount to Send</Label>
                <div className="font-semibold text-lg tabular-nums">
                  {formatCurrency(
                    typeof item.cryptoAmount === "string" ? parseFloat(item.cryptoAmount) : item.cryptoAmount,
                    { currency: "sGHS" }
                  )}
                </div>
              </div>
              {item.fiatAmount && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">You&apos;ll Receive</Label>
                  <div className="font-semibold text-lg tabular-nums text-green-600 dark:text-green-400">
                    {formatCurrency(item.fiatAmount, { currency: "GHS" })}
                  </div>
                </div>
              )}
            </div>

            {/* Fiat Account */}
            {item.fiatAccount && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Receiving Account</Label>
                  <div className="font-medium">{item.fiatAccount.accountName}</div>
                  <div className="text-xs text-muted-foreground">
                    {item.fiatAccount.provider} • {item.fiatAccount.type}
                  </div>
                </div>
              </>
            )}

            {/* Payout Reference */}
            {item.payoutReference && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Payout Reference</Label>
                  <div className="font-mono text-sm">{item.payoutReference}</div>
                </div>
              </>
            )}

            {/* Description */}
            {item.description && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Description</Label>
                  <div className="text-muted-foreground">{item.description}</div>
                </div>
              </>
            )}

            {/* Timeline */}
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Created</Label>
                <div className="text-base">
                  {item.createdAt ? format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a") : "—"}
                </div>
              </div>
              {item.receivedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Received</Label>
                  <div className="text-base">
                    {format(new Date(item.receivedAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                </div>
              )}
              {item.burnedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Burned</Label>
                  <div className="text-base">
                    {format(new Date(item.burnedAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                </div>
              )}
              {item.completedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Completed</Label>
                  <div className="text-base">
                    {format(new Date(item.completedAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

