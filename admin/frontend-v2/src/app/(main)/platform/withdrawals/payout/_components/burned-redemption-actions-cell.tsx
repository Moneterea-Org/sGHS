"use client";

import { useState } from "react";
import { EllipsisVertical, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { BurnedRedemption } from "@/lib/api/redemptions";

import { BurnedRedemptionDetailsDialog } from "./burned-redemption-details-dialog";
import { CompleteRedemptionDialog } from "./complete-redemption-dialog";

export function BurnedRedemptionActionsCell({ redemption }: { redemption: BurnedRedemption }) {
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <CompleteRedemptionDialog
        redemption={redemption}
        open={completeDialogOpen}
        onOpenChange={setCompleteDialogOpen}
      />
      <Button
        size="sm"
        onClick={() => setCompleteDialogOpen(true)}
        className="gap-2"
      >
        <CheckCircle2 className="size-4" />
        Initiate payout
      </Button>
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
          <BurnedRedemptionDetailsDialog redemption={redemption}>
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>View payout details</DropdownMenuItem>
          </BurnedRedemptionDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

