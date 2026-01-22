"use client";

import { EllipsisVertical, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { InitiatedRedemption } from "@/lib/api/redemptions";

import { CheckTransactionDialog } from "./check-transaction-dialog";
import { InitiatedRedemptionDetailsDialog } from "./initiated-redemption-details-dialog";

export function InitiatedRedemptionActionsCell({ redemption }: { redemption: InitiatedRedemption }) {
  return (
    <div className="flex items-center gap-2">
      <CheckTransactionDialog redemption={redemption}>
        <Button size="sm" className="h-8">
          <Search className="mr-1.5 h-3.5 w-3.5" />
          Check transaction
        </Button>
      </CheckTransactionDialog>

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
          <InitiatedRedemptionDetailsDialog redemption={redemption}>
            <DropdownMenuItem onSelect={(event) => event.preventDefault()}>View details</DropdownMenuItem>
          </InitiatedRedemptionDetailsDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
