import { format } from "date-fns";
import type { z } from "zod";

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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, XCircle, Ban } from "lucide-react";

import type { sectionSchema } from "./schema";

const statusConfig = {
  PENDING: { icon: Clock, variant: "secondary" as const, label: "Pending" },
  COMPLETED: { icon: CheckCircle2, variant: "default" as const, label: "Completed" },
  FAILED: { icon: XCircle, variant: "destructive" as const, label: "Failed" },
  CANCELLED: { icon: Ban, variant: "outline" as const, label: "Cancelled" },
} as const;

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "—";
    }
    return format(date, "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "—";
  }
}

export function TableCellViewer({ item }: { item: z.infer<typeof sectionSchema> }) {
  const isMobile = useIsMobile();
  const status = statusConfig[item.status] || statusConfig.PENDING;
  const StatusIcon = status.icon;
  const amount = typeof item.amount === "string" ? parseFloat(item.amount) : item.amount;

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="w-fit px-0 text-left text-foreground font-mono text-sm">
          {item.reference}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>Mint Details</DrawerTitle>
          <DrawerDescription>Transaction reference: {item.reference}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="grid gap-4">
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Amount</Label>
              <div className="font-semibold text-lg tabular-nums">
                {formatCurrency(amount, { currency: item.currency })}
              </div>
            </div>
            <Separator />
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Badge variant={status.variant} className="w-fit gap-1.5">
                <StatusIcon className="size-3" />
                {status.label}
              </Badge>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Currency</Label>
                <div className="font-medium">{item.currency}</div>
              </div>
              {item.metadata?.chainId && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Chain ID</Label>
                  <div className="font-medium">{item.metadata.chainId}</div>
                </div>
              )}
            </div>
            {item.metadata?.transactionHash && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Transaction Hash</Label>
                  <div className="font-mono text-xs break-all">{item.metadata.transactionHash}</div>
                </div>
              </>
            )}
            {item.metadata?.balanceAfter !== undefined && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Balance After</Label>
                  <div className="font-medium tabular-nums">
                    {formatCurrency(item.metadata.balanceAfter, { currency: item.currency })}
                  </div>
                </div>
              </>
            )}
            <Separator />
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Description</Label>
              <div className="text-muted-foreground">{item.description || "—"}</div>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Created</Label>
                <div className="text-base">{formatDate(item.createdAt)}</div>
              </div>
              {item.confirmedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Confirmed</Label>
                  <div className="text-base">{formatDate(item.confirmedAt)}</div>
                </div>
              )}
              {item.completedAt && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs text-muted-foreground">Completed</Label>
                  <div className="text-base">{formatDate(item.completedAt)}</div>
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

