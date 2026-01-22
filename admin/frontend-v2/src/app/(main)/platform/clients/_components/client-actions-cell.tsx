"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { EllipsisVertical } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ClientListItem } from "@/lib/api/clients";
import { useActivateClient, useDeactivateClient } from "@/hooks/use-clients";


export function ClientActionsCell({ client }: { client: ClientListItem }) {
  const activateClient = useActivateClient(client.id);
  const deactivateClient = useDeactivateClient(client.id);
  const [activateOpen, setActivateOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const status = (client.accountStatus ?? client.status)?.toLowerCase();
  const isActive = status === "active";
  const isPending = activateClient.isPending || deactivateClient.isPending;

  const primaryAction = useMemo(() => {
    if (isActive) {
      return {
        label: "Deactivate",
        action: () => setDeactivateOpen(true),
        destructive: true,
        disabled: isPending,
      };
    }
    return {
      label: "Activate",
      action: () => setActivateOpen(true),
      destructive: false,
      disabled: isPending,
    };
  }, [isActive, isPending]);

  return (
    <div className="flex items-center justify-end">
      <AlertDialog open={activateOpen} onOpenChange={setActivateOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activate client</AlertDialogTitle>
            <AlertDialogDescription>
              This will reactivate the client account and allow transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={activateClient.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={activateClient.isPending}
              onClick={(event) => {
                event.preventDefault();
                activateClient.mutate(undefined, { onSuccess: () => setActivateOpen(false) });
              }}
            >
              {activateClient.isPending ? "Activating..." : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate client</AlertDialogTitle>
            <AlertDialogDescription>
              This will temporarily disable the client account and block transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deactivateClient.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deactivateClient.isPending}
              onClick={(event) => {
                event.preventDefault();
                deactivateClient.mutate(undefined, { onSuccess: () => setDeactivateOpen(false) });
              }}
            >
              {deactivateClient.isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Button asChild size="sm" variant="outline">
        <Link href={`/platform/clients/details/${client.id}`}>View</Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
            <EllipsisVertical />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem
            disabled={primaryAction.disabled}
            variant={primaryAction.destructive ? "destructive" : "default"}
            onClick={primaryAction.action}
          >
            {primaryAction.label}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
