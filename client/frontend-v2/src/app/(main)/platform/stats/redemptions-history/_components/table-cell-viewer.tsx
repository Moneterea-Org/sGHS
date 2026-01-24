"use client";

import { CheckCircle2, Clock, XCircle, Ban, Flame, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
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
import type { Redemption } from "@/lib/api/redeems";

const statusConfig = {
  PENDING: { icon: Clock, variant: "secondary" as const, label: "Pending" },
  AWAITING_SGHS: { icon: Clock, variant: "secondary" as const, label: "Awaiting sGHS" },
  SGHS_RECEIVED: { icon: Clock, variant: "secondary" as const, label: "sGHS Received" },
  PENDING_APPROVAL: { icon: Clock, variant: "secondary" as const, label: "Pending Approval" },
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
  const status = item.status || "PENDING";
  const config = statusConfig[status];
  const Icon = config.icon;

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
          <DrawerDescription>Redemption ID: {item.id}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="grid gap-4">
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Crypto Amount</Label>
              <div className="font-semibold text-lg tabular-nums">
                {formatCurrency(
                  typeof item.cryptoAmount === "string" ? parseFloat(item.cryptoAmount) : item.cryptoAmount,
                  { currency: "sGHS" }
                )}
              </div>
            </div>
            {item.fiatAmount && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Fiat Amount</Label>
                  <div className="font-semibold text-lg tabular-nums">
                    {formatCurrency(item.fiatAmount, { currency: "GHS" })}
                  </div>
                </div>
              </>
            )}
            <Separator />
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Badge variant={config.variant} className="w-fit gap-1.5">
                <Icon className="size-3" />
                {config.label}
              </Badge>
            </div>
            {item.fiatAccount && (
              <>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <Label className="text-xs text-muted-foreground">Account</Label>
                    <div className="font-medium">{item.fiatAccount.accountName}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.fiatAccount.provider} • {item.fiatAccount.type}
                    </div>
                  </div>
                </div>
              </>
            )}
            {item.payoutReference && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Payout Reference</Label>
                  <div className="font-mono text-sm">{item.payoutReference}</div>
                </div>
              </>
            )}
            {item.description && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Description</Label>
                  <div className="text-muted-foreground">{item.description}</div>
                </div>
              </>
            )}
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Created</Label>
                <div className="text-base">
                  {item.createdAt ? format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a") : "—"}
                </div>
              </div>
              {item.burnedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Burned</Label>
                  <div className="text-base">
                    {format(new Date(item.burnedAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                </div>
              )}
              {item.receivedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Received</Label>
                  <div className="text-base">
                    {format(new Date(item.receivedAt), "MMM d, yyyy 'at' h:mm a")}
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

