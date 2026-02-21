"use client";

import { EllipsisVertical } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CompletedRedemption } from "@/lib/api/redemptions";

import { CompletedRedemptionDetailsDialog } from "./completed-redemption-details-dialog";

export function CompletedRedemptionActionsCell({ redemption }: { redemption: CompletedRedemption }) {
  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex size-8 text-muted-foreground data-[state=open]:bg-muted"
            size="icon"
          >
            <EllipsisVertical />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <CompletedRedemptionDetailsDialog redemption={redemption}>
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>View payout details</DropdownMenuItem>
          </CompletedRedemptionDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

