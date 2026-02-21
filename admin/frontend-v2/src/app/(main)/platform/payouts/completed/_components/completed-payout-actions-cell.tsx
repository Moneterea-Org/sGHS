"use client";

import { EllipsisVertical, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CompletedPayout } from "@/lib/api/payouts";
import { toast } from "sonner";
import { CompletedPayoutDetailsDialog } from "./completed-payout-details-dialog";

export function CompletedPayoutActionsCell({ payout }: { payout: CompletedPayout }) {
  const handleExport = () => toast.info("Export will be wired to backend", { description: `Payout ID: ${payout.id}` });
  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical /><span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <CompletedPayoutDetailsDialog payout={payout}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </CompletedPayoutDetailsDialog>
          <DropdownMenuItem onClick={handleExport}><FileDown className="mr-2 size-4" />Export</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
