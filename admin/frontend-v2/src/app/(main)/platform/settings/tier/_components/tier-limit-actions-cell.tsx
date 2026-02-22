"use client";

import { useState } from "react";
import { EllipsisVertical, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TierLimit } from "@/lib/api/tier-limits";
import { EditTierLimitDialog } from "./edit-tier-limit-dialog";

export function TierLimitActionsCell({ tierLimit }: { tierLimit: TierLimit }) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  return (
    <>
      <EditTierLimitDialog tierLimit={tierLimit} open={editDialogOpen} onOpenChange={setEditDialogOpen} />
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
              <EllipsisVertical />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
              <Pencil className="mr-2 size-4" />
              Edit Limits
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

