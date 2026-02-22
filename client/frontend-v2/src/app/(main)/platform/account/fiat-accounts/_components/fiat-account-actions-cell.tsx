"use client";

import { MoreHorizontal, Power, PowerOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { FiatAccount } from "@/lib/api/fiat-accounts";
import { useSetDefaultFiatAccount } from "@/hooks/use-set-default-fiat-account";
import { useUpdateFiatAccount } from "@/hooks/use-update-fiat-account";

export function FiatAccountActionsCell({ account }: { account: FiatAccount }) {
  const setDefaultMutation = useSetDefaultFiatAccount();
  const updateMutation = useUpdateFiatAccount();

  const handleSetDefault = () => {
    setDefaultMutation.mutate(account.id);
  };

  const handleToggleActive = () => {
    updateMutation.mutate({
      id: account.id,
      data: { isActive: !account.isActive },
    });
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex size-8 text-muted-foreground data-[state=open]:bg-muted"
            size="icon"
          >
            <MoreHorizontal />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {!account.isDefault && (
            <DropdownMenuItem
              onClick={handleSetDefault}
              disabled={setDefaultMutation.isPending || !account.isVerified}
            >
              Set as Default
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={handleToggleActive}
            disabled={updateMutation.isPending}
          >
            {account.isActive ? (
              <>
                <PowerOff className="mr-2 size-4" />
                Disable
              </>
            ) : (
              <>
                <Power className="mr-2 size-4" />
                Enable
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
