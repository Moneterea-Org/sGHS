"use client";

import { EllipsisVertical, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CompletedMint } from "@/lib/api/mints";
import { toast } from "sonner";
import { CompletedMintDetailsDialog } from "./completed-mint-details-dialog";

export function CompletedMintActionsCell({ mint }: { mint: CompletedMint }) {
  const handleExport = () => toast.info("Export will be wired to backend", { description: `Mint ID: ${mint.id}` });
  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical /><span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <CompletedMintDetailsDialog mint={mint}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>View details</DropdownMenuItem>
          </CompletedMintDetailsDialog>
          <DropdownMenuItem onClick={handleExport}><FileDown className="mr-2 size-4" />Export</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
