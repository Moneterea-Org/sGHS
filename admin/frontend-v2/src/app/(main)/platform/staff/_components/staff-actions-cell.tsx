"use client";

import { useMemo } from "react";
import Link from "next/link";
import { EllipsisVertical } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { StaffListItem } from "@/lib/api/staff";
import { useActivateStaff, useDeactivateStaff } from "@/hooks/use-staff-actions";

export function StaffActionsCell({ staff }: { staff: StaffListItem }) {
  const activateStaff = useActivateStaff();
  const deactivateStaff = useDeactivateStaff();

  const isActive = staff.status === "active";
  const isPending = activateStaff.isPending || deactivateStaff.isPending;
  const canDeactivate = isActive && !isPending;
  const canActivate = !isActive && !isPending;

  const primaryAction = useMemo(() => {
    if (isActive) {
      return {
        label: "Deactivate",
        action: () => deactivateStaff.mutate(staff.id),
        destructive: true,
        disabled: !canDeactivate,
      };
    }
    return {
      label: "Activate",
      action: () => activateStaff.mutate(staff.id),
      destructive: false,
      disabled: !canActivate,
    };
  }, [isActive, canDeactivate, canActivate, staff.id, activateStaff, deactivateStaff]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
          <EllipsisVertical />
          <span className="sr-only">Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem asChild>
          <Link href={`/platform/staff/details/${staff.id}`}>View profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled>Edit access</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={primaryAction.action}
          disabled={primaryAction.disabled}
          variant={primaryAction.destructive ? "destructive" : "default"}
        >
          {primaryAction.label}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
