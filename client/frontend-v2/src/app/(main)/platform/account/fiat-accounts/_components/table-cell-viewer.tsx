import * as React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";

import type { FiatAccount } from "@/lib/api/fiat-accounts";

function formatDate(dateString: string): string | React.ReactNode {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return <span className="text-muted-foreground">—</span>;
    }
    return format(date, "MMM d, yyyy 'at' h:mm a");
  } catch {
    return <span className="text-muted-foreground">—</span>;
  }
}

export function TableCellViewer({ item }: { item: FiatAccount }) {
  const isMobile = useIsMobile();

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="w-fit px-0 text-left text-foreground">
          {item.accountName}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>{item.accountName}</DrawerTitle>
          <DrawerDescription>Fiat account details and information</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <div className="text-muted-foreground text-xs font-medium">Account Number</div>
              <div className="font-mono text-base">{item.accountNumber}</div>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Type</div>
                <Badge variant="outline" className="w-fit">
                  {item.type === "BANK" ? "Bank" : "Mobile Money"}
                </Badge>
              </div>
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Provider</div>
                <div className="text-base">{item.provider}</div>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Currency</div>
                <div className="font-medium text-base">{item.currency}</div>
              </div>
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Status</div>
                <Badge
                  variant={item.isVerified ? "default" : "secondary"}
                  className="flex w-fit items-center gap-1.5"
                >
                  {item.isVerified ? (
                    <>
                      <CheckCircle2 className="size-3" />
                      Verified
                    </>
                  ) : (
                    <>
                      <XCircle className="size-3" />
                      Unverified
                    </>
                  )}
                </Badge>
              </div>
            </div>
            {item.isDefault && (
              <>
                <Separator />
                <div className="grid gap-2">
                  <Badge variant="outline" className="w-fit">
                    Default Account
                  </Badge>
                </div>
              </>
            )}
            {item.label && (
              <>
                <Separator />
                <div className="grid gap-2">
                  <div className="text-muted-foreground text-xs font-medium">Label</div>
                  <div className="text-base">{item.label}</div>
                </div>
              </>
            )}
            {item.description && (
              <>
                <Separator />
                <div className="grid gap-2">
                  <div className="text-muted-foreground text-xs font-medium">Description</div>
                  <div className="text-base">{item.description}</div>
                </div>
              </>
            )}
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Created</div>
                <div className="text-base">{formatDate(item.createdAt)}</div>
              </div>
              <div className="grid gap-2">
                <div className="text-muted-foreground text-xs font-medium">Last Updated</div>
                <div className="text-base">{formatDate(item.updatedAt)}</div>
              </div>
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
